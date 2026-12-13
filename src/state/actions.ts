/* =========================================================
   ORGAAA · ACCIONES
   Lo que hacían done/focus/moveTo/sim y el mapa A de app.js, sin nodos DOM.
   setS guarda; React redibuja. Toasts copiados tal cual de la versión sin React.
   ========================================================= */
import { signOutClerk } from '@/lib/auth';
import { classify, findT, learn, nowStr, openT, uid, wsName, type ClassifyResult } from '@/lib/core';
import { SIM } from '@/lib/data';
import { go } from '@/lib/routes';
import { chatMic } from '@/screens/orga/chat';
import { resetS, S, setS } from '@/state/store';
import { closeAll, openDrawer, setUI, toast, UI } from '@/state/ui';

// done() tacha una tarea: 650 ms de animación en UI.closing y después sí la marca hecha.
export function done(id: string): void {
  const t = findT(id);
  if (!t || t.done || UI().closing.includes(id)) return;
  setUI((u) => {
    if (!u.closing.includes(id)) u.closing.push(id);
  });
  closeAll();
  toast('✓ Una menos');
  setTimeout(() => {
    setS((d) => {
      const task = d.tasks.find((x) => x.id === id);
      if (!task || task.done) return;
      task.done = true;
      task.moved = false;
      d.closed++;
      if (d.focus && d.focus.id === id) d.focus = null;
    });
    setUI((u) => {
      u.closing = u.closing.filter((x) => x !== id);
    });
  }, 650);
}

// undo() deshace un "hecho" y resta uno al contador de cerradas.
export function undo(id: string): void {
  setS((d) => {
    const t = d.tasks.find((x) => x.id === id);
    if (!t) return;
    t.done = false;
    d.closed = Math.max(0, d.closed - 1);
  });
}

// minFoco() = cuántos minutos dura el foco de una tarea: los que dice la tarea (Tiempo), o 10.
export function minFoco(t: { min?: number } | undefined): number {
  const m = Math.round(Number(t?.min) || 10);
  return Math.min(240, Math.max(1, m));
}

// focus() arranca el foco con los minutos de la tarea (o los que se pidan).
export function focus(id: string, minutes?: number): void {
  const t = findT(id);
  if (!t) return;
  minutes = minutes ?? minFoco(t);
  setS((d) => {
    const task = d.tasks.find((x) => x.id === id);
    if (!task) return;
    task.moved = false;
    d.focus = { id, start: Date.now(), dur: minutes * 60000 };
  });
  toast(`${minutes} min. Mirá la isla ↑`);
  if (!['hoy', 'widgets'].includes(UI().route)) go('hoy');
  else closeAll();
}

// focusTop() enfoca el primer pendiente; si no hay, avisa.
export function focusTop(): void {
  const t = openT()[0];
  t ? focus(t.id) : toast('Nada pendiente');
}

// stopFocus() apaga el temporizador de 10 minutos.
export function stopFocus(): void {
  setS((d) => {
    d.focus = null;
  });
}

// moveTo() se usa al soltar una tarjeta en el Kanban: decide qué hacer según la columna.
export function moveTo(id: string, col: string): void {
  const t = findT(id);
  if (!t) return;
  if (col === 'done') return done(id);
  if (col === 'focus') return focus(id);
  setS((d) => {
    const task = d.tasks.find((x) => x.id === id);
    if (!task) return;
    if (task.done) {
      task.done = false;
      d.closed = Math.max(0, d.closed - 1);
    }
    if (d.focus && d.focus.id === id) d.focus = null;
    task.moved = col === 'manana';
  });
  toast(col === 'manana' ? 'A mañana. Sin culpa.' : 'De vuelta a hoy');
}

// move() manda la tarea a mañana (desde el drawer) y suelta el foco si era esa.
export function move(id: string): void {
  const t = findT(id);
  if (!t) return;
  setS((d) => {
    const task = d.tasks.find((x) => x.id === id);
    if (!task) return;
    task.moved = true;
    if (d.focus && d.focus.id === task.id) d.focus = null;
  });
  closeAll();
  toast('A mañana. Sin culpa.');
}

// unmove() la trae de vuelta a hoy.
export function unmove(id: string): void {
  const t = findT(id);
  if (!t) return;
  setS((d) => {
    const task = d.tasks.find((x) => x.id === id);
    if (!task) return;
    task.moved = false;
  });
  toast('De vuelta a hoy');
}

// more() abre o cierra el resto de pendientes en Hoy.
export function more(): void {
  setS((d) => {
    d.showMore = !d.showMore;
  });
}

// setView() cambia Tarjetas / Kanban / Libreta.
export function setView(k: string): void {
  setS((d) => {
    d.view = k;
  });
}

// calDay() elige el día de la vista Semana (0 = hoy).
export function calDay(n: number): void {
  setS((d) => {
    d.calDay = n;
  });
}

// assign() mueve la tarea a un workspace y, si aplica, Orga aprende persona o canal.
export function assign(taskId: string, wsId: string): void {
  const t = findT(taskId);
  if (!t) return;
  const wasOpen = UI().drawer != null;
  let l = '';
  setS((d) => {
    const task = d.tasks.find((x) => x.id === taskId);
    if (!task) return;
    task.ws = wsId;
    l = learn(d, task, wsId);
  });
  toast(l ? '✳ Orga aprendió' : 'Movida a ' + wsName(wsId));
  if (wasOpen) openDrawer({ kind: 'task', id: taskId, learned: l || undefined });
}

// setWs() filtra Daily por un workspace (o 'todo').
export function setWs(id: string): void {
  setS((d) => {
    d.ws = id;
  });
}

/* Simula un mensaje que llega por WhatsApp, Slack o Calendar.
   1) aparece 'Orga está leyendo…' 2) a los 1.6 s se convierte en tarea y classify() decide el workspace. */
export function sim(): void {
  const s = SIM[S().simIdx % SIM.length];
  const mid = uid('m');
  const route = UI().route;
  const leaveKanban = route !== 'hoy' || S().view === 'kanban';
  setS((d) => {
    d.simIdx++;
    d.sources[s.src] = true;
    d.inbox.unshift({
      id: mid,
      src: s.src,
      from: s.from,
      chat: s.chat,
      time: nowStr(),
      gist: s.gist,
      taskId: null,
      reading: true,
      fresh: true,
    });
    if (leaveKanban && d.view === 'kanban') d.view = 'cards';
  });
  setUI((u) => {
    u.flash = { src: s.src, text: `${s.from}: ${s.gist}`, until: Date.now() + 1600 };
  });
  if (route !== 'hoy') go('hoy');
  setTimeout(() => {
    let c: ClassifyResult = { ws: null, conf: 'baja', why: '' };
    setS((d) => {
      // Releer estado fresco: el inbox/tareas pueden haber cambiado en 1.6 s.
      c = classify(s.gist + ' ' + s.task.title, s.from, s.chat, d);
      const id = uid('t');
      d.tasks.push({
        id,
        ws: c.ws,
        title: s.task.title,
        src: s.src,
        from: s.from,
        chat: s.chat,
        due: s.task.due,
        day: s.task.day,
        prio: s.task.prio,
        ord: s.task.prio === 1 ? -1 : 50,
        min: s.task.min,
        start: s.task.start,
      });
      const m = d.inbox.find((x) => x.id === mid);
      if (m) {
        m.reading = false;
        m.taskId = id;
      }
      d.inbox.forEach((x) => {
        x.fresh = false;
      });
    });
    setUI((u) => {
      u.flash = {
        src: s.src,
        text: c.ws ? `Nueva → ${wsName(c.ws)}: ${s.task.title}` : `Nueva: ${s.task.title}`,
        until: Date.now() + 3000,
      };
    });
    toast('✳ Nueva tarea');
  }, 1600);
}

// setBg() guarda el fondo elegido (tinta, papel…).
export function setBg(k: string): void {
  setS((d) => {
    d.bg = k;
  });
}

// setOpt() guarda la opción de marca (propuesta / alternativa).
export function setOpt(k: string): void {
  setS((d) => {
    d.brandOpt = k;
  });
}

// logout() cierra sesión (también en Clerk) y vuelve a la bienvenida.
export function logout(): void {
  setS((d) => {
    d.authed = false;
  });
  void signOutClerk();
  go('bienvenida');
}

// reset() vuelve a la demo desde cero (y cierra la sesión de Clerk).
export function reset(): void {
  resetS();
  void signOutClerk();
  go('bienvenida');
}

// openTask() abre el panel de detalle de una tarea.
export function openTask(id: string): void {
  openDrawer({ kind: 'task', id });
}

// heyOrgaVoz() abre Hey Orga y prende el micrófono (versión sin React: A.voz).
export function heyOrgaVoz(): void {
  go('orga');
  setTimeout(chatMic, 120);
}
