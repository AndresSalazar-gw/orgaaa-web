/* =========================================================
   ORGAAA · ACCIONES DE CUENTA
   Lo que hacía el mapa A de app.js para perfil, conexiones, Recap y
   el cuestionario de nuevo workspace. Chrome importa recapNext/recapPrev
   para las flechas del teclado.
   ========================================================= */
import { classify, uid } from '@/lib/core';
import { CONNECT, SRC } from '@/lib/data';
import { go } from '@/lib/routes';
import { S, setS } from '@/state/store';
import type { AppState, SrcKey } from '@/state/types';
import { closeAll, openModal, toast } from '@/state/ui';

// toggleAcct() abre o cierra el acordeón de workspaces (estilo Spotify).
export function toggleAcct(): void {
  setS((d) => {
    d.acctOpen = !d.acctOpen;
  });
}

// setOut() elige por dónde te llega el resumen (WhatsApp, correo, noti, widget).
export function setOut(k: string): void {
  setS((d) => {
    d.out = k;
  });
}

// setDig() elige a qué hora te llega el resumen diario.
export function setDig(k: string): void {
  setS((d) => {
    d.digest = k;
  });
  toast('Listo');
}

// connect() abre el modal de permisos (o el número de Orga en WhatsApp).
export function connect(k: string): void {
  openModal({ kind: 'connect', k });
}

// pick() marca o desmarca un canal/página que Orga puede leer.
export function pick(app: string, k: string): void {
  setS((d) => {
    const a = d.picks[app] || (d.picks[app] = []);
    const i = a.indexOf(k);
    if (i >= 0) a.splice(i, 1);
    else a.push(k);
  });
}

// allow() conecta la app si ya elegiste al menos un ítem (cuando pide lista).
export function allow(k: string): void {
  const c = CONNECT[k];
  if (!c) return;
  if (c.pick && !(S().picks[k] || []).length) {
    toast('Elegí al menos uno');
    return;
  }
  setS((d) => {
    d.sources[k] = true;
  });
  closeAll();
  const src = SRC[k as SrcKey];
  toast(`✓ ${src ? src.name : k} conectado`);
}

// disconnect() apaga la fuente y cierra el modal.
export function disconnect(k: string): void {
  setS((d) => {
    d.sources[k] = false;
  });
  closeAll();
  toast('Desconectado');
}

// pro() avisa que el plan Pro todavía no existe.
export function pro(): void {
  toast('Pro llega pronto ✳');
}

// recapNext() pasa a la historia siguiente del Recap (y vuelve a la 1 al final).
export function recapNext(): void {
  setS((d) => {
    d.recapI = ((d.recapI || 0) + 1) % 6;
  });
}

// recapPrev() vuelve a la historia anterior.
export function recapPrev(): void {
  setS((d) => {
    d.recapI = ((d.recapI || 0) + 5) % 6;
  });
}

// share() abre el modal para compartir el Recap.
export function share(): void {
  openModal({ kind: 'share' });
}

// shareTo() simula mandar el Recap a una red (demo).
export function shareTo(k: string): void {
  closeAll();
  toast(k === 'Copiar link' ? 'Link copiado (demo)' : 'Listo para ' + k + ' (demo)');
}

// addWs() arranca el cuestionario de un workspace nuevo.
export function addWs(): void {
  setS((d) => {
    d.nw = {
      step: 0,
      name: '',
      type: 'Proyecto',
      color: '#FF6FCF',
      channels: [],
      people: [],
      keywords: [],
      time: [],
    };
  });
  go('nuevo-workspace');
}

// renombrarWs() cambia el nombre de un workspace. Si el ícono era su inicial, pasa a ser la nueva.
// Devuelve false si el nombre queda vacío o ya lo usa otro workspace.
export function renombrarWs(id: string, nombre: string): boolean {
  const name = nombre.replace(/\s+/g, ' ').trim().slice(0, 60);
  const s = S();
  const w = s.workspaces.find((x) => x.id === id);
  if (!w || !name) return false;
  if (name === w.name) return true;
  if (s.workspaces.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) {
    toast('Ya tenés un workspace con ese nombre');
    return false;
  }
  setS((d) => {
    const x = d.workspaces.find((y) => y.id === id);
    if (!x) return;
    if (!x.icon || x.icon === x.name.charAt(0).toUpperCase()) x.icon = name.charAt(0).toUpperCase();
    x.name = name;
  });
  toast('Listo: ahora se llama ' + name);
  return true;
}

// eliminarWs() saca un workspace. Sus tareas NO se borran: quedan sin workspace (se ven en "Todo").
// Con cuenta real, en la base queda archivado.
export function eliminarWs(id: string): void {
  const w = S().workspaces.find((x) => x.id === id);
  if (!w) return;
  setS((d) => {
    d.workspaces = d.workspaces.filter((x) => x.id !== id);
    for (const t of d.tasks) if (t.ws === id) t.ws = null;
    if (d.ws === id) d.ws = 'todo';
  });
  toast('Eliminaste ' + w.name + '. Sus tareas siguen, sin workspace.');
}

// nwSetName() guarda el nombre mientras lo escribís (antes nwCap leía #nwname).
export function nwSetName(name: string): void {
  setS((d) => {
    if (d.nw) d.nw.name = name;
  });
}

// nwNext() pasa a la siguiente pregunta; en el nombre exige que no esté vacío.
export function nwNext(): void {
  const n = S().nw;
  if (!n) return;
  if ((n.step ?? 0) === 0 && !n.name.trim()) {
    toast('Ponele un nombre');
    return;
  }
  setS((d) => {
    if (!d.nw) return;
    d.nw.step = (d.nw.step ?? 0) + 1;
  });
}

// nwBack() vuelve; si estás en la primera pregunta, cancela.
export function nwBack(): void {
  const n = S().nw;
  if (!n) return;
  if ((n.step ?? 0) === 0) {
    nwCancel();
    return;
  }
  setS((d) => {
    if (!d.nw) return;
    d.nw.step = (d.nw.step ?? 0) - 1;
  });
}

// nwCancel() tira el borrador y vuelve a Cuenta.
export function nwCancel(): void {
  setS((d) => {
    d.nw = null;
  });
  go('cuenta');
}

// nwType() elige el tipo de workspace (La U, Trabajo…).
export function nwType(k: string): void {
  setS((d) => {
    if (d.nw) d.nw.type = k;
  });
}

// nwColor() pinta el workspace con el color tocado.
export function nwColor(k: string): void {
  setS((d) => {
    if (d.nw) d.nw.color = k;
  });
}

// nwToggle() prende o apaga un chip (canal, persona, palabra u horario).
function nwToggle(field: 'channels' | 'people' | 'keywords' | 'time', k: string): void {
  setS((d) => {
    if (!d.nw) return;
    const a = d.nw[field];
    const i = a.indexOf(k);
    if (i >= 0) a.splice(i, 1);
    else a.push(k);
  });
}

// nwCh() marca un canal o chat de donde van a salir tareas.
export function nwCh(k: string): void {
  nwToggle('channels', k);
}

// nwPp() marca a una persona del workspace.
export function nwPp(k: string): void {
  nwToggle('people', k);
}

// nwKw() marca una palabra que identifica al workspace.
export function nwKw(k: string): void {
  nwToggle('keywords', k);
}

// nwTime() marca cuándo le dedicás tiempo.
export function nwTime(k: string): void {
  nwToggle('time', k);
}

// nwAdd() agrega una persona o palabra escrita a mano.
export function nwAdd(id: string, val: string): void {
  const v = val.trim();
  if (!v) return;
  const fld = id === 'nwppin' ? 'people' : 'keywords';
  setS((d) => {
    if (!d.nw) return;
    if (!d.nw[fld].includes(v)) d.nw[fld].push(v);
  });
}

// nwDone() crea el workspace, reclasifica lo que no tenía lugar y va a Hoy.
export function nwDone(): void {
  if (!S().nw) return;
  setS((d) => {
    const n = d.nw;
    if (!n) return;
    const id = uid('w');
    const name = n.name.trim();
    d.workspaces.push({
      id,
      name,
      icon: name.charAt(0).toUpperCase(),
      color: n.color,
      type: n.type,
      channels: n.channels,
      people: n.people,
      keywords: n.keywords,
      time: n.time,
    });
    // Orga revisa lo que estaba sin lugar con las reglas nuevas
    d.tasks
      .filter((t) => !t.ws)
      .forEach((t) => {
        const c = classify(t.title, t.from, t.chat, d as AppState);
        if (c.ws) t.ws = c.ws;
      });
    d.ws = id;
    d.nw = null;
    d.acctOpen = true;
  });
  toast('Workspace creado ✳');
  go('hoy');
}
