/* =========================================================
   ORGAAA · TAREAS Y WORKSPACES · LÓGICA (sin Next, sin Drizzle)
   - validarOp():      revisa una operación que mandó la app y la deja limpia (o null si no sirve).
   - aplicarCambios(): aplica un lote de operaciones de un usuario. Cada acción sobre una tarea deja
                       su fila en task_events con la hora exacta ("aprende de tu ritmo").
   - armarTareas():    convierte las filas de la base en lo que devuelve GET /api/estado.
   Reglas: todo se filtra por el userId de Clerk; nada toca tareas ni workspaces de otra persona.
   Habla con la base a través de TareasRepo (real en repo.ts; los tests usan uno en memoria).
   ========================================================= */
import type { NewTask, NewTaskEvent, NewWorkspace, Task } from '../db/schema';
import { uuidDe } from '../ids';
import type { Me } from '../users/me';
import {
  esUuid,
  MAX_OPS_POR_PEDIDO,
  SRCS,
  type Op,
  type PerfilApi,
  type Reglas,
  type EstadoApi,
  type ResultadoOp,
  type SrcApi,
  type TareaApi,
} from './contrato';
import { esEtiquetaRelativa, esFecha, hoyEn, sumarDias, zonaValida } from './fechas';

/* ---------- lo que necesita de la base ---------- */
export type TareaGuardada = Pick<Task, 'id' | 'userId' | 'status' | 'plannedFor' | 'startedAt' | 'movedCount'> &
  Partial<Pick<Task, 'needsReview' | 'reviewMissing' | 'workspaceId' | 'title'>>;

// Corrección = la persona movió una tarea a otro workspace (o la sacó de uno). Queda en el evento
// "updated" (meta.correccion) y la IA la usa como ejemplo para clasificar mejor (src/server/ia).
export type Correccion = { de: string | null; a: string | null; titulo: string };
export type ReglaNueva = { kind: 'channel' | 'person' | 'keyword' | 'time'; value: string; weight: number };

// Escritura = un cambio a guardar. El repo las guarda TODAS juntas (una transacción).
export type Escritura =
  | { t: 'tarea.insertar'; fila: NewTask }
  | { t: 'tarea.actualizar'; id: string; set: Partial<NewTask> }
  | { t: 'evento'; fila: NewTaskEvent }
  | { t: 'entrante.ligar'; id: string; taskId: string }
  | { t: 'ws.insertar'; fila: NewWorkspace; reglas: ReglaNueva[] }
  | { t: 'reglas.reemplazar'; wsId: string; reglas: ReglaNueva[] }
  | { t: 'ws.actualizar'; id: string; set: { name: string; icon: string; updatedAt: Date } }
  // Archiva el workspace y deja sus tareas sin workspace.
  | { t: 'ws.archivar'; id: string; at: Date }
  | { t: 'usuario.perfil'; set: { name: string; rubro: string | null; usos: string[]; apps: string[]; fuente: string | null }; onboardedAt: Date | null };

export interface TareasRepo {
  zonaDe(userId: string): Promise<string | null>;
  // Tareas con esos ids, de CUALQUIER usuario (para detectar ids ajenos).
  tareasPorIds(ids: string[]): Promise<TareaGuardada[]>;
  // Workspaces con esos ids, de cualquier usuario.
  workspacesPorIds(ids: string[]): Promise<{ id: string; userId: string }[]>;
  // Ids de workspaces (no archivados) de la persona.
  workspacesDe(userId: string): Promise<string[]>;
  // De estos ids de evento, cuáles ya están guardados (reintentos).
  eventosExistentes(ids: string[]): Promise<string[]>;
  // Mensaje de "Te escribieron" de esa persona (o null).
  entrante(userId: string, id: string): Promise<{ id: string; taskId: string | null } | null>;
  guardar(userId: string, escrituras: Escritura[]): Promise<void>;
  // Ids de las tareas de la persona que están en ese workspace (para dejar su evento al eliminarlo).
  tareasDeWs(userId: string, wsId: string): Promise<string[]>;
  // Tareas abiertas y movidas, más las cerradas desde `cerradasDesde`.
  listarTareas(userId: string, cerradasDesde: Date): Promise<{ tarea: Task; inboundId: string | null }[]>;
}

/* ---------- validación ---------- */
const texto = (x: unknown, max: number): string | null => (typeof x === 'string' ? x.trim().slice(0, max) : null);
const numero = (x: unknown, min: number, max: number): number | null =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : null;
const lista = (x: unknown, maxItems = 50, maxLargo = 80): string[] | null =>
  Array.isArray(x)
    ? [...new Set(x.filter((v): v is string => typeof v === 'string').map((v) => v.trim().slice(0, maxLargo)).filter(Boolean))].slice(0, maxItems)
    : null;
const esSrc = (x: unknown): x is SrcApi => typeof x === 'string' && (SRCS as readonly string[]).includes(x);

function reglasDe(o: Record<string, unknown>): Reglas | null {
  const channels = lista(o.channels);
  const people = lista(o.people);
  const keywords = lista(o.keywords);
  const time = lista(o.time);
  return channels && people && keywords && time ? { channels, people, keywords, time } : null;
}

// validarOp() devuelve la operación limpia, o null si le falta algo o trae basura.
export function validarOp(x: unknown): Op | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (!esUuid(o.opId) || typeof o.at !== 'string') return null;
  const base = { opId: o.opId.toLowerCase(), at: o.at };
  const id = esUuid(o.id) ? o.id.toLowerCase() : null;
  switch (o.tipo) {
    case 'tarea.crear': {
      const t = (o.tarea ?? {}) as Record<string, unknown>;
      const title = texto(t.title, 300);
      if (!esUuid(t.id) || !title || !esSrc(t.src) || !esFecha(t.plannedFor)) return null;
      return {
        ...base,
        tipo: 'tarea.crear',
        tarea: {
          id: t.id.toLowerCase(),
          ws: esUuid(t.ws) ? t.ws.toLowerCase() : null,
          title,
          src: t.src,
          from: texto(t.from, 120) ?? '',
          chat: texto(t.chat, 120) || null,
          due: texto(t.due, 60) ?? '',
          plannedFor: t.plannedFor,
          prio: Math.round(numero(t.prio, 1, 3) ?? 2),
          ord: numero(t.ord, -1e6, 1e6) ?? 50,
          min: Math.round(numero(t.min, 1, 600) ?? 15),
          start: texto(t.start, 300) ?? '',
          inboundId: esUuid(t.inboundId) ? t.inboundId.toLowerCase() : null,
        },
      };
    }
    case 'tarea.editar': {
      const c = (o.cambios ?? {}) as Record<string, unknown>;
      const cambios: Extract<Op, { tipo: 'tarea.editar' }>['cambios'] = {};
      if ('ws' in c) cambios.ws = esUuid(c.ws) ? c.ws.toLowerCase() : null;
      if ('title' in c) {
        const v = texto(c.title, 300);
        if (!v) return null;
        cambios.title = v;
      }
      if ('start' in c) cambios.start = texto(c.start, 300) ?? '';
      if ('min' in c) {
        const v = numero(c.min, 1, 600);
        if (v == null) return null;
        cambios.min = Math.round(v);
      }
      if (!id || !Object.keys(cambios).length) return null;
      return { ...base, tipo: 'tarea.editar', id, cambios };
    }
    case 'tarea.ordenar': {
      const prio = numero(o.prio, 1, 3);
      const ord = numero(o.ord, -1e6, 1e6);
      if (!id || prio == null || ord == null) return null;
      return { ...base, tipo: 'tarea.ordenar', id, prio: Math.round(prio), ord };
    }
    case 'tarea.cerrar':
    case 'tarea.reabrir':
    case 'tarea.manana':
    case 'tarea.hoy':
    case 'tarea.sugerencia':
      return id ? { ...base, tipo: o.tipo, id } : null;
    case 'tarea.fecha':
      return id && esFecha(o.fecha) ? { ...base, tipo: 'tarea.fecha', id, fecha: o.fecha } : null;
    case 'foco.empezar': {
      const minutos = numero(o.minutos, 1, 240);
      return id && minutos != null ? { ...base, tipo: 'foco.empezar', id, minutos: Math.round(minutos) } : null;
    }
    case 'foco.terminar': {
      const minutos = numero(o.minutos, 0, 240);
      const motivo = o.motivo === 'tiempo' || o.motivo === 'cerrada' ? o.motivo : 'cortado';
      return id && minutos != null ? { ...base, tipo: 'foco.terminar', id, minutos: Math.round(minutos), motivo } : null;
    }
    case 'ws.crear': {
      const w = (o.ws ?? {}) as Record<string, unknown>;
      const name = texto(w.name, 60);
      const reglas = reglasDe(w);
      if (!esUuid(w.id) || !name || !reglas) return null;
      return {
        ...base,
        tipo: 'ws.crear',
        ws: {
          id: w.id.toLowerCase(),
          name,
          icon: texto(w.icon, 4) || name.charAt(0).toUpperCase(),
          color: /^#[0-9a-f]{3,8}$/i.test(String(w.color)) ? String(w.color) : '#EF7A35',
          type: texto(w.type, 40) || 'Personal',
          description: texto(w.description, 140) ?? '',
          ...reglas,
        },
      };
    }
    case 'ws.reglas': {
      const reglas = reglasDe((o.reglas ?? {}) as Record<string, unknown>);
      return id && reglas ? { ...base, tipo: 'ws.reglas', id, reglas } : null;
    }
    case 'ws.renombrar': {
      const name = texto(o.name, 60);
      if (!id || !name) return null;
      return { ...base, tipo: 'ws.renombrar', id, name, icon: texto(o.icon, 4) || name.charAt(0).toUpperCase() };
    }
    case 'ws.eliminar':
      return id ? { ...base, tipo: 'ws.eliminar', id } : null;
    case 'perfil': {
      const p = (o.perfil ?? {}) as Record<string, unknown>;
      const perfil: PerfilApi = {
        name: texto(p.name, 60) ?? '',
        rubro: texto(p.rubro, 60) ?? '',
        usos: lista(p.usos, 20, 40) ?? [],
        apps: lista(p.apps, 20, 20) ?? [],
        fuente: texto(p.fuente, 60) ?? '',
      };
      return { ...base, tipo: 'perfil', perfil, onboarded: o.onboarded === true };
    }
    default:
      return null;
  }
}

/* ---------- aplicar un lote ---------- */
// El usuario todavía no está en la base (la ruta lo crea con obtenerMe y reintenta).
export class UsuarioSinCrearError extends Error {
  constructor() {
    super('El usuario todavía no existe en la base.');
    this.name = 'UsuarioSinCrearError';
  }
}

const PESO = { channel: 3, person: 2, keyword: 1, time: 1 } as const;

// filasDeReglas() pasa las listas de la app (channels, people…) a filas de workspace_rules.
export function filasDeReglas(r: Reglas): ReglaNueva[] {
  return [
    ...r.channels.map((value) => ({ kind: 'channel' as const, value, weight: PESO.channel })),
    ...r.people.map((value) => ({ kind: 'person' as const, value, weight: PESO.person })),
    ...r.keywords.map((value) => ({ kind: 'keyword' as const, value, weight: PESO.keyword })),
    ...r.time.map((value) => ({ kind: 'time' as const, value, weight: PESO.time })),
  ];
}

// horaDe() usa la hora que mandó la app (la exacta del clic) si es creíble; si no, la del servidor.
// Se aceptan hasta 14 días atrás (una cola que estuvo sin red) y 5 minutos adelante (relojes corridos).
export function horaDe(at: string, ahora: Date): Date {
  const t = Date.parse(at);
  if (!Number.isFinite(t) || t > ahora.getTime() + 5 * 60_000 || t < ahora.getTime() - 14 * 86_400_000) return ahora;
  return new Date(t);
}

const OPS_DE_TAREA = new Set([
  'tarea.crear',
  'tarea.editar',
  'tarea.ordenar',
  'tarea.cerrar',
  'tarea.reabrir',
  'tarea.manana',
  'tarea.hoy',
  'tarea.fecha',
  'tarea.sugerencia',
  'foco.empezar',
  'foco.terminar',
]);

// resolver() saca de "lo que falta" lo que la persona ya eligió. Si no queda nada, deja de estar
// "Por revisar" (solo si faltaba algo concreto; la baja confianza se resuelve con "Listo").
function resolver(t: TareaGuardada, item: 'fecha' | 'workspace'): Partial<NewTask> {
  const falta = t.reviewMissing ?? [];
  if (!falta.includes(item)) return {};
  const quedan = falta.filter((f) => f !== item);
  t.reviewMissing = quedan;
  const set: Partial<NewTask> = { reviewMissing: quedan };
  if (!quedan.length) {
    set.needsReview = false;
    t.needsReview = false;
  }
  return set;
}

// aplicarCambios() aplica las operaciones EN ORDEN y guarda todo junto.
// Devuelve qué pasó con cada una (la app saca de su cola las que ya no hay que reintentar).
export async function aplicarCambios(repo: TareasRepo, userId: string, crudas: unknown[], ahora: Date): Promise<ResultadoOp[]> {
  const lote = crudas.slice(0, MAX_OPS_POR_PEDIDO);
  const ops = lote.map(validarOp);
  const resultados: ResultadoOp[] = [];

  const zona = await repo.zonaDe(userId);
  if (zona == null) throw new UsuarioSinCrearError();
  const tz = zonaValida(zona);
  const hoy = hoyEn(tz, ahora);

  // Lo que ya está en la base, de una sola vez.
  const validas = ops.filter((o): o is Op => !!o);
  const idsTareas = [...new Set(validas.flatMap((o) => (o.tipo === 'tarea.crear' ? [o.tarea.id] : 'id' in o && OPS_DE_TAREA.has(o.tipo) ? [o.id] : [])))];
  const idsWsNuevos = validas.flatMap((o) => (o.tipo === 'ws.crear' ? [o.ws.id] : []));
  const opsConEvento = validas.filter((o) => OPS_DE_TAREA.has(o.tipo)).map((o) => o.opId);
  const [tareas, wsAjenos, misWs, eventos] = await Promise.all([
    idsTareas.length ? repo.tareasPorIds(idsTareas) : Promise.resolve([]),
    idsWsNuevos.length ? repo.workspacesPorIds(idsWsNuevos) : Promise.resolve([]),
    repo.workspacesDe(userId),
    opsConEvento.length ? repo.eventosExistentes(opsConEvento) : Promise.resolve([]),
  ]);
  const propias = new Map(tareas.filter((t) => t.userId === userId).map((t) => [t.id, { ...t }]));
  const ajenas = new Set(tareas.filter((t) => t.userId !== userId).map((t) => t.id));
  const wsExistentes = new Map(wsAjenos.map((w) => [w.id, w.userId]));
  const ws = new Set(misWs);
  const vistos = new Set(eventos);

  const escrituras: Escritura[] = [];
  const evento = (o: Op, taskId: string, type: NewTaskEvent['type'], meta?: Record<string, unknown>, id = o.opId) =>
    escrituras.push({ t: 'evento', fila: { id, userId, taskId, type, at: horaDe(o.at, ahora), timezone: tz, meta: meta ?? null } });
  const wsOk = (id: string | null | undefined) => (id && ws.has(id) ? id : null);

  for (let i = 0; i < lote.length; i++) {
    const o = ops[i];
    const crudo = lote[i] as { opId?: unknown } | null;
    if (!o) {
      resultados.push({ opId: typeof crudo?.opId === 'string' ? crudo.opId : '', estado: 'invalida' });
      continue;
    }
    const r = (estado: ResultadoOp['estado'], existente?: string) =>
      resultados.push(existente ? { opId: o.opId, estado, existente } : { opId: o.opId, estado });

    // Reintento (o la misma op dos veces en el lote): ya está guardada.
    if (OPS_DE_TAREA.has(o.tipo)) {
      if (vistos.has(o.opId)) {
        r('repetida');
        continue;
      }
      vistos.add(o.opId);
    }
    const at = horaDe(o.at, ahora);

    switch (o.tipo) {
      case 'tarea.crear': {
        const t = o.tarea;
        if (ajenas.has(t.id)) {
          r('invalida');
          break;
        }
        if (propias.has(t.id)) {
          r('repetida');
          break;
        }
        // "→ tarea" desde un mensaje: si otro dispositivo ya lo convirtió, vale esa tarea.
        let ligar: string | null = null;
        if (t.inboundId) {
          const m = await repo.entrante(userId, t.inboundId);
          if (m?.taskId && m.taskId !== t.id) {
            r('repetida', m.taskId);
            break;
          }
          if (m) ligar = m.id;
        }
        escrituras.push({
          t: 'tarea.insertar',
          fila: {
            id: t.id,
            userId,
            workspaceId: wsOk(t.ws),
            title: t.title,
            firstStep: t.start || null,
            source: t.src,
            sourceFrom: t.from || null,
            sourceChat: t.chat || null,
            dueNote: esEtiquetaRelativa(t.due) ? null : t.due,
            plannedFor: t.plannedFor,
            priority: t.prio,
            sortOrder: t.ord,
            estimateMin: t.min,
            status: 'open',
            inboundMessageId: ligar,
            createdAt: at,
            updatedAt: at,
          },
        });
        evento(o, t.id, 'created', ligar ? { inboundId: ligar } : undefined);
        if (ligar) escrituras.push({ t: 'entrante.ligar', id: ligar, taskId: t.id });
        propias.set(t.id, { id: t.id, userId, status: 'open', plannedFor: t.plannedFor, startedAt: null, movedCount: 0, workspaceId: wsOk(t.ws), title: t.title });
        r('ok');
        break;
      }
      case 'ws.crear': {
        const w = o.ws;
        const dueno = wsExistentes.get(w.id);
        if (dueno && dueno !== userId) {
          r('invalida');
          break;
        }
        if (dueno || ws.has(w.id)) {
          r('repetida');
          break;
        }
        escrituras.push({
          t: 'ws.insertar',
          fila: {
            id: w.id,
            userId,
            name: w.name,
            icon: w.icon,
            color: w.color,
            type: w.type,
            ...(w.description ? { description: w.description } : {}),
            position: ws.size,
            createdAt: at,
            updatedAt: at,
          },
          reglas: filasDeReglas(w),
        });
        ws.add(w.id);
        r('ok');
        break;
      }
      case 'ws.reglas': {
        if (!ws.has(o.id)) {
          r('no_encontrada');
          break;
        }
        escrituras.push({ t: 'reglas.reemplazar', wsId: o.id, reglas: filasDeReglas(o.reglas) });
        r('ok');
        break;
      }
      case 'ws.renombrar': {
        if (!ws.has(o.id)) {
          r('no_encontrada');
          break;
        }
        escrituras.push({ t: 'ws.actualizar', id: o.id, set: { name: o.name, icon: o.icon, updatedAt: at } });
        r('ok');
        break;
      }
      case 'ws.eliminar': {
        // Ya eliminado (reintento) o de otra persona: no hay nada que hacer.
        if (!ws.has(o.id)) {
          r('no_encontrada');
          break;
        }
        // Cada tarea que queda sin workspace deja su evento (id fijo: un reintento no lo duplica).
        for (const taskId of await repo.tareasDeWs(userId, o.id)) {
          escrituras.push({
            t: 'evento',
            fila: {
              id: uuidDe(o.opId + ':' + taskId),
              userId,
              taskId,
              type: 'updated',
              at,
              timezone: tz,
              meta: { campos: ['ws'], de: o.id, a: null, motivo: 'workspace_eliminado' },
            },
          });
        }
        escrituras.push({ t: 'ws.archivar', id: o.id, at });
        ws.delete(o.id);
        r('ok');
        break;
      }
      case 'perfil': {
        const p = o.perfil;
        escrituras.push({
          t: 'usuario.perfil',
          set: { name: p.name, rubro: p.rubro || null, usos: p.usos, apps: p.apps, fuente: p.fuente || null },
          onboardedAt: o.onboarded ? at : null,
        });
        r('ok');
        break;
      }
      default: {
        // Todas las demás son sobre una tarea que ya existe y es de esta persona.
        const t = propias.get(o.id);
        if (!t) {
          r('no_encontrada');
          break;
        }
        const actualizar = (set: Partial<NewTask>) => escrituras.push({ t: 'tarea.actualizar', id: t.id, set: { ...set, updatedAt: at } });
        switch (o.tipo) {
          case 'tarea.editar': {
            const set: Partial<NewTask> = {};
            let correccion: Correccion | null = null;
            if ('ws' in o.cambios) {
              const a = wsOk(o.cambios.ws);
              const de = t.workspaceId ?? null;
              Object.assign(set, { workspaceId: a }, resolver(t, 'workspace'));
              if (a !== de) correccion = { de, a, titulo: (o.cambios.title ?? t.title ?? '').slice(0, 120) };
              t.workspaceId = a;
            }
            if (o.cambios.title !== undefined) {
              set.title = o.cambios.title;
              t.title = o.cambios.title;
            }
            if (o.cambios.start !== undefined) set.firstStep = o.cambios.start || null;
            if (o.cambios.min !== undefined) set.estimateMin = o.cambios.min;
            actualizar(set);
            evento(o, t.id, 'updated', { campos: Object.keys(o.cambios), ...(correccion ? { correccion } : {}) });
            break;
          }
          case 'tarea.ordenar':
            actualizar({ priority: o.prio, sortOrder: o.ord });
            evento(o, t.id, 'reprioritized', { prio: o.prio, ord: o.ord });
            break;
          case 'tarea.cerrar':
            actualizar({ status: 'done', completedAt: at });
            t.status = 'done';
            evento(o, t.id, 'completed');
            break;
          case 'tarea.reabrir':
            actualizar({ status: 'open', completedAt: null });
            t.status = 'open';
            evento(o, t.id, 'reopened');
            break;
          case 'tarea.manana': {
            const a = sumarDias(hoy, 1);
            t.movedCount += 1;
            actualizar({ status: 'moved', plannedFor: a, movedCount: t.movedCount, completedAt: null });
            evento(o, t.id, 'moved', { de: t.plannedFor, a });
            t.status = 'moved';
            t.plannedFor = a;
            break;
          }
          case 'tarea.hoy':
            actualizar({ status: 'open', plannedFor: hoy });
            evento(o, t.id, 'updated', { campos: ['plannedFor'], de: t.plannedFor, a: hoy });
            t.status = 'open';
            t.plannedFor = hoy;
            break;
          case 'tarea.fecha': {
            // Hoy o un día futuro. Una fecha pasada se toma como hoy.
            const a = o.fecha < hoy ? hoy : o.fecha;
            actualizar({ status: 'open', plannedFor: a, completedAt: null, ...resolver(t, 'fecha') });
            evento(o, t.id, 'updated', { campos: ['plannedFor'], de: t.plannedFor, a });
            t.status = 'open';
            t.plannedFor = a;
            break;
          }
          case 'tarea.sugerencia':
            actualizar({ suggestionClosedAt: at, needsReview: false });
            t.needsReview = false;
            evento(o, t.id, 'updated', { campos: ['sugerencia'] });
            break;
          case 'foco.empezar':
            // La primera vez que se enfoca, la tarea queda "empezada".
            if (!t.startedAt) {
              actualizar({ startedAt: at });
              t.startedAt = at;
              evento(o, t.id, 'started', undefined, uuidDe(o.opId + ':started'));
            }
            evento(o, t.id, 'focus_started', { minutos: o.minutos });
            break;
          case 'foco.terminar':
            evento(o, t.id, 'focus_ended', { minutos: o.minutos, motivo: o.motivo });
            break;
        }
        r('ok');
      }
    }
  }

  if (escrituras.length) await repo.guardar(userId, escrituras);
  return resultados;
}

/* ---------- leer ---------- */
// Cuántos días atrás se devuelven las tareas cerradas (para "Hechas" y el contador).
export const DIAS_CERRADAS = 7;

// armarTareas() convierte las filas en lo que usa la app.
export function armarTareas(filas: { tarea: Task; inboundId: string | null }[]): TareaApi[] {
  return filas.map(({ tarea: t, inboundId }) => ({
    id: t.id,
    ws: t.workspaceId,
    title: t.title,
    src: (esSrc(t.source) ? t.source : 'voz') as SrcApi,
    from: t.sourceFrom || 'Vos',
    chat: t.sourceChat,
    dueNote: t.dueNote,
    plannedFor: t.plannedFor,
    status: t.status === 'done' ? 'done' : t.status === 'moved' ? 'moved' : 'open',
    prio: t.priority,
    ord: t.sortOrder,
    min: t.estimateMin ?? 15,
    start: t.firstStep ?? '',
    inboundId,
    ...(t.aiCreated
      ? { ai: true, banner: !t.suggestionClosedAt && t.status !== 'done', revisar: t.needsReview, falta: t.reviewMissing ?? [] }
      : {}),
  }));
}

// armarEstado() junta perfil, workspaces y tareas en la respuesta de GET /api/estado.
export function armarEstado(me: Me, filas: { tarea: Task; inboundId: string | null }[], ahora: Date): EstadoApi {
  const tz = zonaValida(me.user.timezone);
  return {
    user: { ...me.user, timezone: tz },
    settings: { view: me.settings.view, bg: me.settings.bg, brandOpt: me.settings.brandOpt, coachDone: me.settings.coachDone },
    workspaces: me.workspaces,
    tareas: armarTareas(filas),
    hoy: hoyEn(tz, ahora),
  };
}
