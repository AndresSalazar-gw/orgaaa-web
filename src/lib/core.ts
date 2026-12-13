/* =========================================================
   ORGAAA · NÚCLEO
   Utilidades y la lógica que decide a qué workspace va cada tarea.
   Sin DOM: el estado se lee de S() (o del snapshot que pase el caller).
   ========================================================= */
import type { Draft } from 'immer';
import { AVC } from '@/lib/data';
import { nuevoUuid } from '@/server/tareas/contrato';
import { diasEntre, esFecha, hoyEn, sumarDias } from '@/server/tareas/fechas';
import { cuentaActiva, zonaCuenta } from '@/state/modo';
import { S } from '@/state/store';
import type { AppState, InboxMsg, Task, Workspace } from '@/state/types';

// uid() crea un id único al azar, por ejemplo 't4f9k2a' para una tarea nueva.
// Con una cuenta real, las tareas ('t') y los workspaces ('w') llevan un UUID: es su id en la base,
// así la pantalla no tiene que esperar al servidor para tener el id definitivo.
export function uid(p: string): string {
  if (cuentaActiva() && (p === 't' || p === 'w')) return nuevoUuid();
  return p + Math.random().toString(36).slice(2, 8);
}
// short() recorta un texto largo y le pone '…' al final.
export function short(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}
// cap() pone la primera letra en mayúscula.
export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// nowStr() devuelve la hora actual en formato de El Salvador (ej. 3:30 p. m.).
export function nowStr(): string {
  return new Date().toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' });
}
// dayStr() devuelve el día de hoy (o de hoy + off días) como 'Miércoles 18'.
export function dayStr(off = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + off);
  return cap(d.toLocaleDateString('es-SV', { weekday: 'long', day: 'numeric' }));
}
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

// diaDeTarea() = el día en que está planeada la tarea, para leerlo de un vistazo:
// "Hoy · dom 13", "Mañana" o "Vie 18". Con cuenta real sale de la fecha guardada (plannedFor);
// en la demo, de los días desde hoy (day). Lo atrasado cuenta como hoy.
export function diaDeTarea(t: Pick<Task, 'day' | 'moved' | 'plannedFor'>, hoy: string = hoyEn(zonaCuenta())): string {
  if (t.moved) return 'Mañana';
  const fecha = esFecha(t.plannedFor) ? t.plannedFor : sumarDias(hoy, Math.max(0, Math.round(t.day || 0)));
  const n = diasEntre(hoy, fecha);
  const dia = n <= 0 ? hoy : fecha;
  const [y, m, d] = dia.split('-').map(Number);
  const dow = DIAS_CORTOS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  if (n <= 0) return `Hoy · ${dow} ${d}`;
  if (n === 1) return 'Mañana';
  return `${cap(dow)} ${d}`;
}

// avc() elige siempre el mismo color de avatar para un mismo nombre.
export function avc(n: string): string {
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVC[h % AVC.length];
}
// fmt() convierte milisegundos a 'minutos:segundos' para el temporizador (ej. 9:58).
export function fmt(ms: number): string {
  ms = Math.max(0, ms);
  const s = Math.ceil(ms / 1000);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
// left() = cuánto tiempo le queda al foco. now y s se pasan para no leer Date/S a escondidas.
export function left(now = Date.now(), s: AppState = S()): number {
  return s.focus ? s.focus.start + s.focus.dur - now : 0;
}
// progress() = qué tanto avanzó el foco, de 0 a 1 (sirve para barras y anillos).
export function progress(now = Date.now(), s: AppState = S()): number {
  return s.focus ? Math.min(1, (now - s.focus.start) / s.focus.dur) : 0;
}
// Nombre del usuario; si todavía no lo escribió, usamos 'Andrea' (la persona de la investigación).
export function userName(s: AppState = S()): string {
  return s.profile.name || 'Andrea';
}

/* ---------- workspaces ---------- */
// Una fila de workspace: [id, nombre, ícono, color?]. 'Todo' no trae color.
export type WsRow = [id: string, name: string, icon: string, color?: string];

// Lista de workspaces incluyendo 'Todo' al inicio.
export function wsAll(s: AppState = S()): WsRow[] {
  return [['todo', 'Todo', '✳'], ...s.workspaces.map((w) => [w.id, w.name, w.icon, w.color] as WsRow)];
}
// Busca un workspace por su id.
export function wsById(id: string, s: AppState = S()): Workspace | undefined {
  return s.workspaces.find((w) => w.id === id);
}
// Devuelve el nombre de un workspace a partir de su id.
export function wsName(id: string | null | undefined, s: AppState = S()): string {
  return (wsAll(s).find((w) => w[0] === id) || [0, 'Sin asignar'])[1];
}
// Devuelve el color de un workspace (gris si no existe).
export function wsCol(id: string | null | undefined, s: AppState = S()): string {
  return (wsById(id || '', s) || { color: '#888' }).color;
}

/* Orga decide a qué workspace va cada tarea sumando señales:
   canal de origen = 3 · persona = 2 · palabra clave = 1
   ≥3 asigna solo · 1–2 asigna y deja corregir · 0 pregunta "¿Dónde va?" */
export type ClassifyResult = {
  ws: string | null;
  conf: 'alta' | 'media' | 'baja';
  why: string;
};

// classify() puntúa cada workspace y se queda con el de mayor score.
export function classify(
  text: string,
  from?: string | null,
  channel?: string | null,
  s: AppState = S(),
): ClassifyResult {
  const T = (text + ' ' + (from || '') + ' ' + (channel || '')).toLowerCase();
  let best: { ws: string; sc: number; why: string } | null = null;
  // for...of (no forEach) para que TypeScript vea la asignación a best.
  for (const w of s.workspaces) {
    let sc = 0;
    const why: string[] = [];
    for (const c of w.channels) {
      if ((channel && channel.toLowerCase() === c.toLowerCase()) || T.includes(c.toLowerCase())) {
        sc += 3;
        why.push(c);
      }
    }
    for (const p of w.people) {
      if (T.includes(p.toLowerCase())) {
        sc += 2;
        why.push(p);
      }
    }
    for (const k of w.keywords) {
      if (T.includes(k.toLowerCase())) {
        sc += 1;
        why.push('“' + k + '”');
      }
    }
    if (sc > 0 && (!best || sc > best.sc)) best = { ws: w.id, sc, why: why.slice(0, 2).join(', ') };
  }
  return best
    ? { ws: best.ws, conf: best.sc >= 3 ? 'alta' : 'media', why: best.why }
    : { ws: null, conf: 'baja', why: '' };
}
/* Cuando el usuario corrige, Orga aprende: agrega la persona o el canal a las reglas.
   Mutá el borrador de immer (los callers hacen setS(d => learn(d, …))). */
export function learn(draft: Draft<AppState>, t: Pick<Task, 'from' | 'chat'>, wsId: string): string {
  const w = draft.workspaces.find((x) => x.id === wsId);
  if (!w) return '';
  if (t.from && t.from !== 'Vos' && !w.people.includes(t.from)) {
    draft.workspaces.forEach((x) => {
      x.people = x.people.filter((p) => p !== t.from);
    });
    w.people.push(t.from);
    return `${t.from} → ${w.name}`;
  }
  if (t.chat && !w.channels.includes(t.chat)) {
    w.channels.push(t.chat);
    return `${t.chat} → ${w.name}`;
  }
  return '';
}

/* ---------- selectores ---------- */
// ¿Está conectada esta app? La voz (Hey Orga) siempre cuenta como conectada.
export function srcOn(k: string, s: AppState = S()): boolean {
  return k === 'voz' || s.sources[k] === true;
}
// ¿La tarea pertenece al workspace que está viendo el usuario?
export function wsOk(t: Pick<Task, 'ws'>, s: AppState = S()): boolean {
  return s.ws === 'todo' || t.ws === s.ws;
}
// vis() = tareas visibles: de apps conectadas y del workspace actual.
export function vis(s: AppState = S()): Task[] {
  return s.tasks.filter((t) => srcOn(t.src, s) && wsOk(t, s));
}
// openT() = pendientes de hoy, ordenados por prioridad (1 primero) y luego por orden (ord).
// Una tarea sin workspace es una tarea normal: el workspace es opcional.
export function openT(s: AppState = S()): Task[] {
  return vis(s)
    .filter((t) => !t.done && !t.moved)
    .sort((a, b) => a.prio - b.prio || a.ord - b.ord);
}
// unsure() = tareas que Orga no supo dónde poner (sin workspace).
export function unsure(s: AppState = S()): Task[] {
  return s.tasks.filter((t) => !t.done && !t.ws && srcOn(t.src, s));
}
// Busca una tarea por id.
export function findT(id: string, s: AppState = S()): Task | undefined {
  return s.tasks.find((t) => t.id === id);
}
// Busca el mensaje original (WhatsApp, Slack...) que generó una tarea.
export function msgFor(id: string, s: AppState = S()): InboxMsg | undefined {
  return s.inbox.find((m) => m.taskId === id);
}
