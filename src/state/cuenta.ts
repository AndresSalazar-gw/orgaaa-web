/* =========================================================
   ORGAAA · ESTADO DE UNA CUENTA REAL (funciones puras)
   - estadoVacio(): cómo arranca una cuenta en este navegador antes de que conteste el servidor.
   - mezclar():     arma el estado nuevo con lo que dice la base, SIN perder lo que la persona hizo
                    y todavía está en la cola (eso gana hasta que el servidor lo confirme).
   Las pantallas siguen leyendo la misma forma de AppState: acá se traducen las fechas reales
   (planned_for + zona horaria) a los campos que usan (day, due, moved, done).
   ========================================================= */
import { seed } from '@/lib/data';
import type { EstadoApi, Op, TareaApi, WorkspaceApi } from '@/server/tareas/contrato';
import { diasEntre, etiquetaDia } from '@/server/tareas/fechas';
import type { AppState, Task, Workspace } from './types';

// estadoVacio() = una cuenta sin nada de la demo (ni tareas, ni mensajes, ni calendario de ejemplo).
export function estadoVacio(onboarded: boolean): AppState {
  const s = seed();
  return {
    ...s,
    authed: true,
    onboarded,
    profile: { ...s.profile, apps: [] },
    workspaces: [],
    tasks: [],
    inbox: [],
    events: [],
    hist: { done: [], missed: [] },
    picks: { slack: [], notion: [] },
    waTareas: {},
    closed: 0,
  };
}

// tareaDesdeApi() traduce una tarea de la base a la forma de la app.
export function tareaDesdeApi(t: TareaApi, hoy: string): Task {
  const dia = t.plannedFor ? diasEntre(hoy, t.plannedFor) : 0;
  const done = t.status === 'done';
  // "Pasada a mañana" solo mientras ese día no llegó: al día siguiente vuelve sola a Hoy.
  const moved = !done && t.status === 'moved' && dia > 0;
  const tarea: Task = {
    id: t.id,
    ws: t.ws,
    title: t.title,
    src: t.src,
    from: t.from,
    due: t.dueNote || (t.plannedFor ? etiquetaDia(t.plannedFor, hoy) : 'Hoy'),
    day: Math.max(0, dia),
    prio: t.prio,
    ord: t.ord,
    min: t.min,
    start: t.start,
  };
  if (t.chat) tarea.chat = t.chat;
  if (done) tarea.done = true;
  if (moved) tarea.moved = true;
  if (t.plannedFor) tarea.plannedFor = t.plannedFor;
  if (t.inboundId) tarea.inboundId = t.inboundId;
  if (t.ai) {
    tarea.ai = true;
    tarea.banner = !!t.banner && !done;
    tarea.revisar = !!t.revisar;
    tarea.falta = t.falta ?? [];
    // Anotada por Orga para un día que todavía no llegó: se ve en Semana y el banner avisa.
    if (!done && !moved && dia > 0) tarea.luego = true;
  }
  return tarea;
}

export function wsDesdeApi(w: WorkspaceApi): Workspace {
  return {
    id: w.id,
    name: w.name,
    icon: w.icon,
    color: w.color,
    type: w.type,
    ...(w.description ? { description: w.description } : {}),
    channels: w.channels,
    people: w.people,
    keywords: w.keywords,
    time: w.time,
  };
}

// Qué ids tienen cambios en la cola (todavía sin confirmar por el servidor).
// wsEliminados: workspaces que se eliminaron acá y la base todavía no confirmó (no tienen que volver).
export type Pendientes = { tareas: Set<string>; ws: Set<string>; wsEliminados: Set<string>; perfil: boolean };

export function pendientesDe(cola: Op[]): Pendientes {
  const p: Pendientes = { tareas: new Set(), ws: new Set(), wsEliminados: new Set(), perfil: false };
  for (const o of cola) {
    if (o.tipo === 'tarea.crear') p.tareas.add(o.tarea.id);
    else if (o.tipo === 'ws.crear') p.ws.add(o.ws.id);
    else if (o.tipo === 'ws.reglas' || o.tipo === 'ws.renombrar') p.ws.add(o.id);
    else if (o.tipo === 'ws.eliminar') p.wsEliminados.add(o.id);
    else if (o.tipo === 'perfil') p.perfil = true;
    else if (o.tipo.startsWith('tarea.')) p.tareas.add((o as { id: string }).id);
  }
  return p;
}

// mismo() compara dos objetos planos por su JSON (para reusar el objeto viejo y no redibujar).
const mismo = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// mezclar() = estado de la base + lo pendiente de este dispositivo encima.
export function mezclar(local: AppState, api: EstadoApi, pend: Pendientes): AppState {
  const hoy = api.hoy;

  // Tareas: la base manda, salvo las que tienen cambios propios sin confirmar.
  const locales = new Map(local.tasks.map((t) => [t.id, t]));
  const enServidor = new Set(api.tareas.map((t) => t.id));
  const tasks: Task[] = api.tareas.map((t) => {
    const l = locales.get(t.id);
    if (l && pend.tareas.has(t.id)) return l;
    // Su workspace se eliminó acá y la base todavía no lo confirmó: ya va sin workspace.
    const nueva = tareaDesdeApi(t.ws && pend.wsEliminados.has(t.ws) ? { ...t, ws: null } : t, hoy);
    return l && mismo(l, nueva) ? l : nueva;
  });
  // Las creadas acá que todavía no llegaron a la base.
  for (const t of local.tasks) if (!enServidor.has(t.id) && pend.tareas.has(t.id)) tasks.push(t);

  // Workspaces: igual.
  const wsLocales = new Map(local.workspaces.map((w) => [w.id, w]));
  const wsServidor = new Set(api.workspaces.map((w) => w.id));
  const workspaces: Workspace[] = api.workspaces.filter((w) => !pend.wsEliminados.has(w.id)).map((w) => {
    const l = wsLocales.get(w.id);
    if (l && pend.ws.has(w.id)) return l;
    const nuevo = wsDesdeApi(w);
    return l && mismo(l, nuevo) ? l : nuevo;
  });
  for (const w of local.workspaces) if (!wsServidor.has(w.id) && pend.ws.has(w.id)) workspaces.push(w);

  // Perfil: el de la base, salvo que haya un cambio sin confirmar o esté a medio "Crear perfil" acá.
  const u = api.user;
  const profile =
    pend.perfil || !u.onboardedAt
      ? { ...local.profile, name: local.profile.name || u.name, email: local.profile.email || u.email }
      : { name: u.name, email: u.email || local.profile.email, rubro: u.rubro ?? '', uso: u.usos, apps: u.apps, fuente: u.fuente ?? '' };

  // Una app que trajo tareas nuevas (de otro dispositivo) se prende, igual que al simular un mensaje.
  const sources = { ...local.sources };
  for (const t of tasks) if (!locales.has(t.id) && t.src !== 'voz' && !sources[t.src]) sources[t.src] = true;

  const focusTask = local.focus ? tasks.find((t) => t.id === local.focus!.id) : null;
  return {
    ...local,
    authed: true,
    onboarded: local.onboarded || !!u.onboardedAt,
    profile: mismo(profile, local.profile) ? local.profile : profile,
    workspaces: mismo(workspaces, local.workspaces) ? local.workspaces : workspaces,
    tasks,
    sources: mismo(sources, local.sources) ? local.sources : sources,
    closed: tasks.filter((t) => t.done).length,
    // Si el workspace elegido ya no existe, vuelve a "Todo".
    ws: local.ws === 'todo' || workspaces.some((w) => w.id === local.ws) ? local.ws : 'todo',
    // Si la tarea en foco se cerró en otro dispositivo, se apaga el foco.
    focus: local.focus && focusTask && !focusTask.done ? local.focus : null,
  };
}
