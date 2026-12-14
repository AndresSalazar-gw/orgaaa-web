// @vitest-environment node
/* Pruebas de tareas y workspaces (src/server/tareas): operaciones, eventos, fechas con zona horaria,
   idempotencia y que nadie toque lo de otra persona. Repositorio en memoria: no tocan la base real. */
import { describe, expect, it } from 'vitest';
import type { NewTask, NewTaskEvent, Task } from '@/server/db/schema';
import { crearLimitador } from '@/server/limite';
import { nuevoUuid, type Op } from '@/server/tareas/contrato';
import { diasEntre, esFecha, etiquetaDia, hoyEn, sumarDias } from '@/server/tareas/fechas';
import {
  aplicarCambios,
  armarTareas,
  horaDe,
  UsuarioSinCrearError,
  validarOp,
  type Escritura,
  type ReglaNueva,
  type TareasRepo,
} from '@/server/tareas/servicio';

const YO = 'user_yo';
const OTRO = 'user_otro';
// 17 dic 2026, 23:30 en El Salvador (UTC-6) = 18 dic 05:30 UTC. "Hoy" para la persona es el 17.
const AHORA = new Date('2026-12-18T05:30:00Z');

/* ---------- repositorio en memoria ---------- */
export function repoEnMemoria() {
  const usuarios = new Map<string, { timezone: string; name: string; onboardedAt: Date | null; apps: string[] }>([
    [YO, { timezone: 'America/El_Salvador', name: '', onboardedAt: null, apps: [] }],
    [OTRO, { timezone: 'America/El_Salvador', name: '', onboardedAt: null, apps: [] }],
  ]);
  const tareas = new Map<string, NewTask>();
  const eventos = new Map<string, NewTaskEvent>();
  const ws = new Map<string, { id: string; userId: string; name: string; icon?: string; description?: string | null; archivedAt?: Date | null }>();
  const reglas = new Map<string, ReglaNueva[]>();
  const entrantes = new Map<string, { id: string; userId: string; taskId: string | null; status: string }>();
  const guardados: Escritura[][] = [];

  const repo: TareasRepo = {
    async zonaDe(userId) {
      return usuarios.get(userId)?.timezone ?? null;
    },
    async tareasPorIds(ids) {
      return ids
        .map((id) => tareas.get(id))
        .filter((t): t is NewTask => !!t)
        .map((t) => ({
          id: t.id!,
          userId: t.userId,
          status: t.status ?? 'open',
          plannedFor: t.plannedFor ?? null,
          startedAt: t.startedAt ?? null,
          movedCount: t.movedCount ?? 0,
          needsReview: t.needsReview ?? false,
          reviewMissing: t.reviewMissing ?? [],
          workspaceId: t.workspaceId ?? null,
          title: t.title,
        }));
    },
    async workspacesPorIds(ids) {
      return ids.map((id) => ws.get(id)).filter((w): w is NonNullable<typeof w> => !!w);
    },
    async workspacesDe(userId) {
      return [...ws.values()].filter((w) => w.userId === userId && !w.archivedAt).map((w) => w.id);
    },
    async tareasDeWs(userId, wsId) {
      return [...tareas.values()].filter((t) => t.userId === userId && t.workspaceId === wsId).map((t) => t.id!);
    },
    async eventosExistentes(ids) {
      return ids.filter((id) => eventos.has(id));
    },
    async entrante(userId, id) {
      const m = entrantes.get(id);
      return m && m.userId === userId ? { id: m.id, taskId: m.taskId } : null;
    },
    async guardar(userId, escrituras) {
      guardados.push(escrituras);
      for (const e of escrituras) {
        if (e.t === 'tarea.insertar') {
          if (!tareas.has(e.fila.id!)) tareas.set(e.fila.id!, { movedCount: 0, ...e.fila });
        } else if (e.t === 'tarea.actualizar') {
          const t = tareas.get(e.id);
          if (t && t.userId === userId) Object.assign(t, e.set);
        } else if (e.t === 'evento') {
          if (!eventos.has(e.fila.id!)) eventos.set(e.fila.id!, e.fila);
        } else if (e.t === 'entrante.ligar') {
          const m = entrantes.get(e.id);
          if (m && m.userId === userId && !m.taskId) Object.assign(m, { taskId: e.taskId, status: 'converted' });
        } else if (e.t === 'ws.insertar') {
          if (!ws.has(e.fila.id!)) ws.set(e.fila.id!, { id: e.fila.id!, userId, name: e.fila.name, description: e.fila.description ?? null });
          reglas.set(e.fila.id!, e.reglas);
        } else if (e.t === 'reglas.reemplazar') {
          reglas.set(e.wsId, e.reglas);
        } else if (e.t === 'ws.actualizar') {
          const w = ws.get(e.id);
          if (w && w.userId === userId) Object.assign(w, { name: e.set.name, icon: e.set.icon });
        } else if (e.t === 'ws.archivar') {
          const w = ws.get(e.id);
          if (w && w.userId === userId) w.archivedAt = e.at;
          for (const t of tareas.values()) if (t.userId === userId && t.workspaceId === e.id) t.workspaceId = null;
        } else if (e.t === 'usuario.perfil') {
          const u = usuarios.get(userId)!;
          Object.assign(u, { name: e.set.name, apps: e.set.apps });
          if (e.onboardedAt && !u.onboardedAt) u.onboardedAt = e.onboardedAt;
        }
      }
    },
    async listarTareas(userId) {
      return [...tareas.values()]
        .filter((t) => t.userId === userId)
        .map((t) => ({ tarea: t as Task, inboundId: [...entrantes.values()].find((m) => m.taskId === t.id)?.id ?? null }));
    },
  };
  return { repo, usuarios, tareas, eventos, ws, reglas, entrantes, guardados };
}

/* ---------- ayudas ---------- */
const at = AHORA.toISOString();
const op = <T extends Omit<Op, 'opId' | 'at'>>(o: T) => ({ opId: nuevoUuid(), at, ...o }) as unknown as Op;
function crear(extra: Record<string, unknown> = {}) {
  const id = nuevoUuid();
  return {
    id,
    op: op({
      tipo: 'tarea.crear',
      tarea: { id, ws: null, title: 'Pantallas del prototipo', src: 'wa', from: 'Graciela', chat: 'UMH', due: 'Hoy', plannedFor: '2026-12-17', prio: 1, ord: 0, min: 25, start: 'Abrí Figma', ...extra },
    } as never),
  };
}
const tiposDe = (eventos: Map<string, NewTaskEvent>, taskId: string) => [...eventos.values()].filter((e) => e.taskId === taskId).map((e) => e.type);

/* ---------- fechas ---------- */
describe('fechas con zona horaria', () => {
  it('"hoy" depende de la zona: a las 23:30 en El Salvador todavía es el 17', () => {
    expect(hoyEn('America/El_Salvador', AHORA)).toBe('2026-12-17');
    expect(hoyEn('UTC', AHORA)).toBe('2026-12-18');
  });
  it('una zona inválida cae en El Salvador', () => {
    expect(hoyEn('Marte/Base', AHORA)).toBe('2026-12-17');
  });
  it('suma días cruzando mes y año', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28');
    expect(diasEntre('2026-12-17', '2026-12-20')).toBe(3);
  });
  it('etiquetas cortas como las muestra la app', () => {
    expect(etiquetaDia('2026-12-17', '2026-12-17')).toBe('Hoy');
    expect(etiquetaDia('2026-12-16', '2026-12-17')).toBe('Hoy');
    expect(etiquetaDia('2026-12-18', '2026-12-17')).toBe('Mañana');
    expect(etiquetaDia('2026-12-18', '2026-12-16')).toBe('Vie');
    expect(etiquetaDia('2027-01-05', '2026-12-17')).toBe('5/1');
  });
  it('valida fechas de verdad', () => {
    expect(esFecha('2026-02-30')).toBe(false);
    expect(esFecha('2026-12-17')).toBe(true);
    expect(esFecha('17/12/2026')).toBe(false);
  });
});

/* ---------- validación ---------- */
describe('validarOp', () => {
  it('rechaza basura, ids que no son UUID y tipos desconocidos', () => {
    expect(validarOp(null)).toBeNull();
    expect(validarOp({ opId: 'x', at, tipo: 'tarea.cerrar', id: nuevoUuid() })).toBeNull();
    expect(validarOp({ opId: nuevoUuid(), at, tipo: 'tarea.cerrar', id: 't1' })).toBeNull();
    expect(validarOp({ opId: nuevoUuid(), at, tipo: 'tarea.borrar', id: nuevoUuid() })).toBeNull();
  });
  it('recorta textos largos y acota números', () => {
    const { op: o } = crear({ title: 'x'.repeat(1000), prio: 9, min: -5 });
    const v = validarOp(o);
    expect(v?.tipo).toBe('tarea.crear');
    if (v?.tipo !== 'tarea.crear') return;
    expect(v.tarea.title).toHaveLength(300);
    expect(v.tarea.prio).toBe(3);
    expect(v.tarea.min).toBe(1);
  });
  it('la hora del cliente se usa si es creíble; si no, la del servidor', () => {
    expect(horaDe('2026-12-18T05:00:00Z', AHORA).toISOString()).toBe('2026-12-18T05:00:00.000Z');
    expect(horaDe('2030-01-01T00:00:00Z', AHORA)).toBe(AHORA);
    expect(horaDe('basura', AHORA)).toBe(AHORA);
  });
});

/* ---------- aplicarCambios ---------- */
describe('aplicarCambios', () => {
  it('crea una tarea con su evento "created" y la hora exacta', async () => {
    const { repo, tareas, eventos } = repoEnMemoria();
    const { id, op: o } = crear();
    const r = await aplicarCambios(repo, YO, [o], AHORA);
    expect(r).toEqual([{ opId: o.opId, estado: 'ok' }]);
    expect(tareas.get(id)).toMatchObject({ userId: YO, title: 'Pantallas del prototipo', status: 'open', plannedFor: '2026-12-17', source: 'wa', dueNote: null });
    const ev = eventos.get(o.opId)!;
    expect(ev).toMatchObject({ type: 'created', taskId: id, userId: YO, timezone: 'America/El_Salvador' });
    expect(ev.at).toEqual(AHORA);
  });

  it('completar, deshacer, pasar a mañana y volver: cada uno con su evento', async () => {
    const { repo, tareas, eventos } = repoEnMemoria();
    const { id, op: o } = crear();
    await aplicarCambios(repo, YO, [o], AHORA);
    await aplicarCambios(repo, YO, [op({ tipo: 'tarea.cerrar', id })], AHORA);
    expect(tareas.get(id)).toMatchObject({ status: 'done', completedAt: AHORA });
    await aplicarCambios(repo, YO, [op({ tipo: 'tarea.reabrir', id })], AHORA);
    expect(tareas.get(id)).toMatchObject({ status: 'open', completedAt: null });
    await aplicarCambios(repo, YO, [op({ tipo: 'tarea.manana', id })], AHORA);
    // Mañana = 18 (en El Salvador), aunque en UTC ya sea 18.
    expect(tareas.get(id)).toMatchObject({ status: 'moved', plannedFor: '2026-12-18', movedCount: 1 });
    await aplicarCambios(repo, YO, [op({ tipo: 'tarea.hoy', id })], AHORA);
    expect(tareas.get(id)).toMatchObject({ status: 'open', plannedFor: '2026-12-17' });
    expect(tiposDe(eventos, id)).toEqual(['created', 'completed', 'reopened', 'moved', 'updated']);
    const movida = [...eventos.values()].find((e) => e.type === 'moved')!;
    expect(movida.meta).toEqual({ de: '2026-12-17', a: '2026-12-18' });
  });

  it('reordenar y editar dejan "reprioritized" y "updated"', async () => {
    const { repo, tareas, eventos } = repoEnMemoria();
    const { id, op: o } = crear();
    await aplicarCambios(repo, YO, [o], AHORA);
    await aplicarCambios(repo, YO, [op({ tipo: 'tarea.ordenar', id, prio: 2, ord: 3.5 }), op({ tipo: 'tarea.editar', id, cambios: { start: 'Abrí el archivo' } })], AHORA);
    expect(tareas.get(id)).toMatchObject({ priority: 2, sortOrder: 3.5, firstStep: 'Abrí el archivo' });
    expect(tiposDe(eventos, id)).toEqual(['created', 'reprioritized', 'updated']);
  });

  it('foco: la primera vez marca "started"; las siguientes solo el foco', async () => {
    const { repo, tareas, eventos } = repoEnMemoria();
    const { id, op: o } = crear();
    await aplicarCambios(repo, YO, [o], AHORA);
    await aplicarCambios(repo, YO, [op({ tipo: 'foco.empezar', id, minutos: 10 }), op({ tipo: 'foco.terminar', id, minutos: 10, motivo: 'tiempo' })], AHORA);
    await aplicarCambios(repo, YO, [op({ tipo: 'foco.empezar', id, minutos: 10 })], AHORA);
    expect(tareas.get(id)?.startedAt).toEqual(AHORA);
    expect(tiposDe(eventos, id)).toEqual(['created', 'started', 'focus_started', 'focus_ended', 'focus_started']);
    expect([...eventos.values()].find((e) => e.type === 'focus_ended')?.meta).toEqual({ minutos: 10, motivo: 'tiempo' });
  });

  it('reintentar el mismo lote no duplica nada', async () => {
    const { repo, tareas, eventos } = repoEnMemoria();
    const { id, op: o } = crear();
    const cerrar = op({ tipo: 'tarea.cerrar', id });
    await aplicarCambios(repo, YO, [o, cerrar], AHORA);
    const r = await aplicarCambios(repo, YO, [o, cerrar], AHORA);
    expect(r.map((x) => x.estado)).toEqual(['repetida', 'repetida']);
    expect(tareas.size).toBe(1);
    expect(eventos.size).toBe(2);
  });

  it('la misma op dos veces en un lote cuenta una sola vez', async () => {
    const { repo, eventos } = repoEnMemoria();
    const { op: o } = crear();
    const r = await aplicarCambios(repo, YO, [o, o], AHORA);
    expect(r.map((x) => x.estado)).toEqual(['ok', 'repetida']);
    expect(eventos.size).toBe(1);
  });

  it('nadie toca tareas ni workspaces de otra persona', async () => {
    const { repo, tareas, eventos, ws } = repoEnMemoria();
    const { id, op: o } = crear();
    await aplicarCambios(repo, OTRO, [o], AHORA);
    const r = await aplicarCambios(repo, YO, [op({ tipo: 'tarea.cerrar', id }), crear({}).op], AHORA);
    expect(r[0].estado).toBe('no_encontrada');
    expect(tareas.get(id)?.status).toBe('open');
    // Crear con un id que ya es de otra persona: inválida.
    const robo = await aplicarCambios(repo, YO, [{ ...crear().op, tarea: { ...(o as Extract<Op, { tipo: 'tarea.crear' }>).tarea }, opId: nuevoUuid() } as Op], AHORA);
    expect(robo[0].estado).toBe('invalida');
    // Una tarea propia no puede apuntar al workspace de otra persona.
    const ajeno = nuevoUuid();
    ws.set(ajeno, { id: ajeno, userId: OTRO, name: 'Ajeno' });
    const c = crear({ ws: ajeno });
    await aplicarCambios(repo, YO, [c.op], AHORA);
    expect(tareas.get(c.id)?.workspaceId).toBeNull();
    expect([...eventos.values()].filter((e) => e.userId === YO && e.taskId === id)).toEqual([]);
  });

  it('una op inválida no frena a las demás', async () => {
    const { repo } = repoEnMemoria();
    const { op: o } = crear();
    const r = await aplicarCambios(repo, YO, [{ opId: 'mala', tipo: 'tarea.cerrar' }, o], AHORA);
    expect(r).toEqual([{ opId: 'mala', estado: 'invalida' }, { opId: o.opId, estado: 'ok' }]);
  });

  it('"→ tarea" liga el mensaje y no duplica si otro dispositivo ya lo convirtió', async () => {
    const { repo, tareas, entrantes } = repoEnMemoria();
    const msg = nuevoUuid();
    entrantes.set(msg, { id: msg, userId: YO, taskId: null, status: 'new' });
    const a = crear({ inboundId: msg });
    await aplicarCambios(repo, YO, [a.op], AHORA);
    expect(entrantes.get(msg)).toMatchObject({ taskId: a.id, status: 'converted' });
    // El celular, sin enterarse, intenta convertir el mismo mensaje con otra tarea.
    const b = crear({ inboundId: msg });
    const r = await aplicarCambios(repo, YO, [b.op], AHORA);
    expect(r[0]).toEqual({ opId: b.op.opId, estado: 'repetida', existente: a.id });
    expect(tareas.has(b.id)).toBe(false);
    // Un mensaje de otra persona no se liga.
    const ajeno = nuevoUuid();
    entrantes.set(ajeno, { id: ajeno, userId: OTRO, taskId: null, status: 'new' });
    await aplicarCambios(repo, YO, [crear({ inboundId: ajeno }).op], AHORA);
    expect(entrantes.get(ajeno)?.taskId).toBeNull();
  });

  it('workspace nuevo con "¿De qué se trata?": se guarda la descripción (recortada); vacía no se manda', async () => {
    const { repo, ws } = repoEnMemoria();
    const a = nuevoUuid();
    const b = nuevoUuid();
    const base = { icon: 'T', color: '#FF6FCF', type: 'Trabajo', channels: [], people: [], keywords: [], time: [] };
    await aplicarCambios(
      repo,
      YO,
      [
        op({ tipo: 'ws.crear', ws: { id: a, name: 'Trabajo', description: '  mi trabajo, artes y reels para clientes ', ...base } }),
        op({ tipo: 'ws.crear', ws: { id: b, name: 'Casa', description: '', ...base } }),
      ],
      AHORA,
    );
    expect(ws.get(a)!.description).toBe('mi trabajo, artes y reels para clientes');
    expect(ws.get(b)!.description).toBeNull();
    const largo = validarOp(op({ tipo: 'ws.crear', ws: { id: a, name: 'X', description: 'x'.repeat(500), ...base } }));
    expect((largo as Extract<Op, { tipo: 'ws.crear' }>).ws.description).toHaveLength(140);
  });

  it('workspace nuevo con reglas; después Orga aprende y se reemplazan', async () => {
    const { repo, ws, reglas } = repoEnMemoria();
    const id = nuevoUuid();
    await aplicarCambios(repo, YO, [op({ tipo: 'ws.crear', ws: { id, name: 'Tesis', icon: 'T', color: '#FF6FCF', type: 'La U', channels: ['Aula'], people: [], keywords: ['tesis'], time: [] } })], AHORA);
    expect(ws.get(id)).toMatchObject({ userId: YO, name: 'Tesis' });
    expect(reglas.get(id)).toEqual([
      { kind: 'channel', value: 'Aula', weight: 3 },
      { kind: 'keyword', value: 'tesis', weight: 1 },
    ]);
    await aplicarCambios(repo, YO, [op({ tipo: 'ws.reglas', id, reglas: { channels: ['Aula'], people: ['Graciela'], keywords: ['tesis'], time: [] } })], AHORA);
    expect(reglas.get(id)?.find((r) => r.kind === 'person')).toEqual({ kind: 'person', value: 'Graciela', weight: 2 });
    // Las reglas de un workspace ajeno no se tocan.
    const r = await aplicarCambios(repo, OTRO, [op({ tipo: 'ws.reglas', id, reglas: { channels: [], people: [], keywords: [], time: [] } })], AHORA);
    expect(r[0].estado).toBe('no_encontrada');
  });

  it('el perfil se guarda y "onboarded" queda con fecha', async () => {
    const { repo, usuarios } = repoEnMemoria();
    await aplicarCambios(repo, YO, [op({ tipo: 'perfil', perfil: { name: 'Sofía', rubro: 'Diseño', usos: ['u'], apps: ['wa'], fuente: 'TikTok' }, onboarded: true })], AHORA);
    expect(usuarios.get(YO)).toMatchObject({ name: 'Sofía', apps: ['wa'], onboardedAt: AHORA });
  });

  it('si el usuario no está en la base, avisa para crearlo primero', async () => {
    const { repo } = repoEnMemoria();
    await expect(aplicarCambios(repo, 'user_nuevo', [crear().op], AHORA)).rejects.toBeInstanceOf(UsuarioSinCrearError);
  });

  it('armarTareas devuelve lo que necesita la app', async () => {
    const { repo, entrantes } = repoEnMemoria();
    const msg = nuevoUuid();
    entrantes.set(msg, { id: msg, userId: YO, taskId: null, status: 'new' });
    const { id, op: o } = crear({ inboundId: msg, due: 'antes del 20', src: 'voz', from: '' });
    await aplicarCambios(repo, YO, [o], AHORA);
    const [t] = armarTareas(await repo.listarTareas(YO, AHORA));
    expect(t).toMatchObject({ id, status: 'open', dueNote: 'antes del 20', plannedFor: '2026-12-17', from: 'Vos', src: 'voz', inboundId: msg, start: 'Abrí Figma', min: 25 });
  });
});

/* ---------- tareas que creó Orga (IA): banner y "Por revisar" ---------- */
describe('banner de Orga', () => {
  // Una tarea como la deja la IA (ver src/server/ia/servicio.ts).
  function deIA(repo: ReturnType<typeof repoEnMemoria>, extra: Partial<NewTask> = {}) {
    const id = nuevoUuid();
    repo.tareas.set(id, {
      id,
      userId: YO,
      title: 'Mandar prototipos a Diego',
      source: 'wa',
      plannedFor: '2026-12-17',
      status: 'open',
      aiCreated: true,
      needsReview: true,
      reviewMissing: ['fecha', 'workspace'],
      ...extra,
    });
    return id;
  }

  it('armarTareas avisa que la creó Orga, si el banner sigue abierto y qué falta', async () => {
    const r = repoEnMemoria();
    const id = deIA(r);
    const [t] = armarTareas(await r.repo.listarTareas(YO, AHORA));
    expect(t).toMatchObject({ id, ai: true, banner: true, revisar: true, falta: ['fecha', 'workspace'] });
    // Las tareas normales no traen nada de esto.
    const { op: o } = crear();
    await aplicarCambios(r.repo, YO, [o], AHORA);
    const normal = armarTareas(await r.repo.listarTareas(YO, AHORA)).find((x) => x.id !== id)!;
    expect(normal.ai).toBeUndefined();
  });

  it('elegir el día resuelve "falta fecha"; elegir workspace resuelve el resto y deja de estar Por revisar', async () => {
    const r = repoEnMemoria();
    const wsId = nuevoUuid();
    r.ws.set(wsId, { id: wsId, userId: YO, name: 'Trabajo' });
    const id = deIA(r);
    expect((await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.fecha', id, fecha: '2026-12-18' } as never)], AHORA))[0].estado).toBe('ok');
    expect(r.tareas.get(id)).toMatchObject({ plannedFor: '2026-12-18', status: 'open', reviewMissing: ['workspace'] });
    expect(r.tareas.get(id)!.needsReview).toBe(true);
    await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.editar', id, cambios: { ws: wsId } } as never)], AHORA);
    expect(r.tareas.get(id)).toMatchObject({ workspaceId: wsId, reviewMissing: [], needsReview: false });
    expect(tiposDe(r.eventos, id)).toEqual(['updated', 'updated']);
  });

  it('una fecha pasada se toma como hoy', async () => {
    const r = repoEnMemoria();
    const id = deIA(r, { plannedFor: '2026-12-20' });
    await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.fecha', id, fecha: '2026-12-01' } as never)], AHORA);
    expect(r.tareas.get(id)!.plannedFor).toBe('2026-12-17');
  });

  it('"Listo" cierra el banner y saca "Por revisar"', async () => {
    const r = repoEnMemoria();
    const id = deIA(r);
    await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.sugerencia', id } as never)], AHORA);
    const [t] = armarTareas(await r.repo.listarTareas(YO, AHORA));
    expect(t).toMatchObject({ banner: false, revisar: false });
  });

  it('no se puede tocar la tarea de otra persona ni mandar una fecha rota', async () => {
    const r = repoEnMemoria();
    const id = deIA(r, { userId: OTRO });
    expect((await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.sugerencia', id } as never)], AHORA))[0].estado).toBe('no_encontrada');
    expect(validarOp(op({ tipo: 'tarea.fecha', id, fecha: 'viernes' } as never))).toBeNull();
  });
});

/* ---------- correcciones: Orga aprende cuando movés una tarea de workspace ---------- */
describe('correcciones de workspace', () => {
  const metaDe = (r: ReturnType<typeof repoEnMemoria>, taskId: string) =>
    [...r.eventos.values()].filter((e) => e.taskId === taskId && e.type === 'updated').map((e) => e.meta as Record<string, unknown>);

  it('mover a otro workspace (o sacarla de uno) queda como corrección con de, a y título', async () => {
    const r = repoEnMemoria();
    const w1 = nuevoUuid();
    const w2 = nuevoUuid();
    r.ws.set(w1, { id: w1, userId: YO, name: 'Trabajo' });
    r.ws.set(w2, { id: w2, userId: YO, name: 'Personal' });
    const { id, op: o } = crear({ ws: w1 });
    await aplicarCambios(r.repo, YO, [o], AHORA);
    await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.editar', id, cambios: { ws: w2 } } as never)], AHORA);
    await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.editar', id, cambios: { ws: null } } as never)], AHORA);
    expect(metaDe(r, id).map((m) => m.correccion)).toEqual([
      { de: w1, a: w2, titulo: 'Pantallas del prototipo' },
      { de: w2, a: null, titulo: 'Pantallas del prototipo' },
    ]);
  });

  it('cambiar solo el texto, o "mover" al mismo workspace, no es corrección', async () => {
    const r = repoEnMemoria();
    const w1 = nuevoUuid();
    r.ws.set(w1, { id: w1, userId: YO, name: 'Trabajo' });
    const { id, op: o } = crear({ ws: w1 });
    await aplicarCambios(r.repo, YO, [o], AHORA);
    await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.editar', id, cambios: { title: 'Otro' } } as never), op({ tipo: 'tarea.editar', id, cambios: { ws: w1 } } as never)], AHORA);
    expect(metaDe(r, id).every((m) => !('correccion' in m))).toBe(true);
  });

  it('un workspace ajeno no cuenta: la tarea queda sin workspace', async () => {
    const r = repoEnMemoria();
    const ajeno = nuevoUuid();
    r.ws.set(ajeno, { id: ajeno, userId: OTRO, name: 'X' });
    const { id, op: o } = crear();
    await aplicarCambios(r.repo, YO, [o], AHORA);
    await aplicarCambios(r.repo, YO, [op({ tipo: 'tarea.editar', id, cambios: { ws: ajeno } } as never)], AHORA);
    expect(r.tareas.get(id)!.workspaceId).toBeNull();
    expect(metaDe(r, id)[0].correccion).toBeUndefined();
  });

  it('al eliminar un workspace, sus tareas sin workspace NO cuentan como corrección', async () => {
    const r = repoEnMemoria();
    const w1 = nuevoUuid();
    r.ws.set(w1, { id: w1, userId: YO, name: 'Trabajo' });
    const { id, op: o } = crear({ ws: w1 });
    await aplicarCambios(r.repo, YO, [o], AHORA);
    await aplicarCambios(r.repo, YO, [op({ tipo: 'ws.eliminar', id: w1 } as never)], AHORA);
    expect(metaDe(r, id)).toEqual([{ campos: ['ws'], de: w1, a: null, motivo: 'workspace_eliminado' }]);
  });
});

/* ---------- renombrar y eliminar workspace ---------- */
describe('renombrar y eliminar workspace', () => {
  function conWs() {
    const r = repoEnMemoria();
    const wsId = nuevoUuid();
    r.ws.set(wsId, { id: wsId, userId: YO, name: 'Trabajo', icon: 'T' });
    return { ...r, wsId };
  }

  it('renombrar cambia nombre e ícono', async () => {
    const r = conWs();
    const [res] = await aplicarCambios(r.repo, YO, [op({ tipo: 'ws.renombrar', id: r.wsId, name: 'Oficina', icon: 'O' } as never)], AHORA);
    expect(res.estado).toBe('ok');
    expect(r.ws.get(r.wsId)).toMatchObject({ name: 'Oficina', icon: 'O' });
  });

  it('un nombre vacío no vale', () => {
    expect(validarOp(op({ tipo: 'ws.renombrar', id: nuevoUuid(), name: '   ', icon: '' } as never))).toBeNull();
  });

  it('eliminar archiva el workspace y sus tareas quedan sin workspace (no se borran), cada una con su evento', async () => {
    const r = conWs();
    const a = crear({ ws: r.wsId });
    const b = crear({ ws: r.wsId });
    const c = crear();
    await aplicarCambios(r.repo, YO, [a.op, b.op, c.op], AHORA);
    expect(r.tareas.get(a.id)!.workspaceId).toBe(r.wsId);
    const [res] = await aplicarCambios(r.repo, YO, [op({ tipo: 'ws.eliminar', id: r.wsId } as never)], AHORA);
    expect(res.estado).toBe('ok');
    expect(r.ws.get(r.wsId)!.archivedAt).toEqual(AHORA);
    expect(r.tareas.size).toBe(3);
    expect([a.id, b.id].map((id) => r.tareas.get(id)!.workspaceId)).toEqual([null, null]);
    expect(tiposDe(r.eventos, a.id)).toEqual(['created', 'updated']);
    expect(tiposDe(r.eventos, c.id)).toEqual(['created']);
    const ev = [...r.eventos.values()].find((e) => e.taskId === a.id && e.type === 'updated')!;
    expect(ev.meta).toMatchObject({ campos: ['ws'], de: r.wsId, motivo: 'workspace_eliminado' });
    // Ya no aparece entre los workspaces de la persona; un reintento no hace nada.
    expect(await r.repo.workspacesDe(YO)).toEqual([]);
    expect((await aplicarCambios(r.repo, YO, [op({ tipo: 'ws.eliminar', id: r.wsId } as never)], AHORA))[0].estado).toBe('no_encontrada');
  });

  it('no se puede eliminar ni renombrar el workspace de otra persona', async () => {
    const r = conWs();
    const res = await aplicarCambios(r.repo, OTRO, [op({ tipo: 'ws.eliminar', id: r.wsId } as never), op({ tipo: 'ws.renombrar', id: r.wsId, name: 'X', icon: 'X' } as never)], AHORA);
    expect(res.map((x) => x.estado)).toEqual(['no_encontrada', 'no_encontrada']);
    expect(r.ws.get(r.wsId)!.name).toBe('Trabajo');
    expect(r.ws.get(r.wsId)!.archivedAt).toBeUndefined();
  });
});

describe('límite de pedidos', () => {
  it('deja pasar hasta el máximo por ventana, por usuario', () => {
    const l = crearLimitador({ max: 2, ventanaMs: 1000 });
    expect([l.permitir('a', 0), l.permitir('a', 10), l.permitir('a', 20)]).toEqual([true, true, false]);
    expect(l.permitir('b', 20)).toBe(true);
    expect(l.permitir('a', 1500)).toBe(true);
  });
});
