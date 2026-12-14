/* =========================================================
   ORGAAA · DIFERENCIAS → OPERACIONES (función pura)
   En vez de tocar cada botón, la sincronización compara el estado de antes con el de después de
   cada cambio y deduce qué pasó: tarea nueva, cerrada, reabierta, a mañana, reordenada, foco…
   Así cualquier camino (Hoy, Kanban, Libreta, Hey Orga, voz, "Simular", "Reordenar") se guarda solo.
   Con immer, lo que no cambió conserva el mismo objeto: comparar es barato.
   ========================================================= */
import { esUuid, type Op, type Reglas, type TareaNueva } from '@/server/tareas/contrato';
import { sumarDias } from '@/server/tareas/fechas';
import type { AppState, Task, Workspace } from './types';

export type Contexto = { ahora: number; hoy: string; nuevoId: () => string };

// Distribuye Omit sobre cada variante de Op (Omit sobre la unión entera las mezclaría).
type SinBase<T> = T extends unknown ? Omit<T, 'opId' | 'at'> : never;

const mismaLista = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const reglasDe = (w: Workspace): Reglas => ({ channels: w.channels, people: w.people, keywords: w.keywords, time: w.time });

// tareaNueva() arma lo que se manda al crear una tarea.
function tareaNueva(t: Task, hoy: string): TareaNueva {
  return {
    id: t.id,
    ws: t.ws,
    title: t.title,
    src: t.src,
    from: t.from,
    chat: t.chat ?? null,
    due: t.due,
    plannedFor: t.plannedFor ?? sumarDias(hoy, t.moved ? 1 : Math.max(0, Math.round(t.day || 0))),
    prio: t.prio,
    ord: t.ord,
    min: t.min,
    start: t.start,
    inboundId: t.inboundId ?? null,
  };
}

export function diffEstados(a: AppState, b: AppState, ctx: Contexto): Op[] {
  const at = new Date(ctx.ahora).toISOString();
  const ops: Op[] = [];
  const add = (o: SinBase<Op>) => ops.push({ ...o, opId: ctx.nuevoId(), at } as Op);

  /* ---------- workspaces (primero: las tareas nuevas pueden apuntar a uno nuevo) ---------- */
  // Eliminados: el servidor deja sus tareas sin workspace (con su evento), así que acá no se manda
  // un "editar" por cada tarea.
  const eliminados = new Set<string>();
  if (a.workspaces !== b.workspaces) {
    const ahora = new Set(b.workspaces.map((w) => w.id));
    for (const w of a.workspaces) {
      if (esUuid(w.id) && !ahora.has(w.id)) {
        eliminados.add(w.id);
        add({ tipo: 'ws.eliminar', id: w.id });
      }
    }
    const antes = new Map(a.workspaces.map((w) => [w.id, w]));
    for (const w of b.workspaces) {
      if (!esUuid(w.id)) continue;
      const p = antes.get(w.id);
      if (p === w) continue;
      if (!p) {
        add({
          tipo: 'ws.crear',
          ws: { id: w.id, name: w.name, icon: w.icon, color: w.color, type: w.type, description: w.description ?? '', ...reglasDe(w) },
        });
        continue;
      }
      if (p.name !== w.name || p.icon !== w.icon) add({ tipo: 'ws.renombrar', id: w.id, name: w.name, icon: w.icon });
      // Orga aprendió (persona o canal) o cambiaron las reglas.
      if (!mismaLista(p.channels, w.channels) || !mismaLista(p.people, w.people) || !mismaLista(p.keywords, w.keywords) || !mismaLista(p.time, w.time))
        add({ tipo: 'ws.reglas', id: w.id, reglas: reglasDe(w) });
    }
  }

  /* ---------- tareas ---------- */
  if (a.tasks !== b.tasks) {
    const antes = new Map(a.tasks.map((t) => [t.id, t]));
    for (const t of b.tasks) {
      if (!esUuid(t.id)) continue;
      const p = antes.get(t.id);
      if (p === t) continue;
      if (!p) {
        add({ tipo: 'tarea.crear', tarea: tareaNueva(t, ctx.hoy) });
        if (t.done) add({ tipo: 'tarea.cerrar', id: t.id });
        else if (t.moved) add({ tipo: 'tarea.manana', id: t.id });
        continue;
      }
      // Texto o workspace → "updated".
      const cambios: { ws?: string | null; title?: string; start?: string; min?: number } = {};
      if (p.ws !== t.ws && !(t.ws === null && p.ws && eliminados.has(p.ws))) cambios.ws = t.ws;
      if (p.title !== t.title) cambios.title = t.title;
      if (p.start !== t.start) cambios.start = t.start;
      if (p.min !== t.min) cambios.min = t.min;
      if (Object.keys(cambios).length) add({ tipo: 'tarea.editar', id: t.id, cambios });
      // Orden o prioridad → "reprioritized".
      if (p.prio !== t.prio || p.ord !== t.ord) add({ tipo: 'tarea.ordenar', id: t.id, prio: t.prio, ord: t.ord });
      // Hecha / deshecha.
      if (!p.done && t.done) add({ tipo: 'tarea.cerrar', id: t.id });
      else if (p.done && !t.done) add({ tipo: 'tarea.reabrir', id: t.id });
      // A mañana / de vuelta a hoy (si se cerró, "moved" se apaga solo: no es volver a hoy).
      if (!p.moved && t.moved && !t.done) add({ tipo: 'tarea.manana', id: t.id });
      else if (p.moved && !t.moved && !t.done) add({ tipo: 'tarea.hoy', id: t.id });
      // Otro día elegido en el banner de Orga ([Hoy] [Mañana] [Vie]).
      else if (p.moved === t.moved && !t.done && t.plannedFor && p.plannedFor !== t.plannedFor)
        add({ tipo: 'tarea.fecha', id: t.id, fecha: t.plannedFor });
      // "Listo" en el banner de Orga.
      if (p.banner && !t.banner) add({ tipo: 'tarea.sugerencia', id: t.id });
    }
  }

  /* ---------- foco de 10 minutos ---------- */
  const fa = a.focus;
  const fb = b.focus;
  const otro = (x: AppState['focus'], y: AppState['focus']) => !y || !x || x.id !== y.id || x.start !== y.start;
  if (fa && otro(fa, fb) && esUuid(fa.id)) {
    const duro = Math.max(0, ctx.ahora - fa.start);
    const cerrada = b.tasks.find((t) => t.id === fa.id)?.done;
    const motivo = duro >= fa.dur - 2000 ? 'tiempo' : cerrada ? 'cerrada' : 'cortado';
    add({ tipo: 'foco.terminar', id: fa.id, minutos: Math.round(duro / 60000), motivo });
  }
  if (fb && otro(fb, fa) && esUuid(fb.id)) add({ tipo: 'foco.empezar', id: fb.id, minutos: Math.max(1, Math.round(fb.dur / 60000)) });

  /* ---------- perfil ("Crear perfil") ---------- */
  const pa = a.profile;
  const pb = b.profile;
  if (
    a.onboarded !== b.onboarded ||
    (pa !== pb && (pa.name !== pb.name || pa.rubro !== pb.rubro || pa.fuente !== pb.fuente || !mismaLista(pa.uso, pb.uso) || !mismaLista(pa.apps, pb.apps)))
  )
    add({
      tipo: 'perfil',
      perfil: { name: pb.name.trim(), rubro: pb.rubro, usos: pb.uso, apps: pb.apps, fuente: pb.fuente },
      onboarded: b.onboarded,
    });

  return ops;
}
