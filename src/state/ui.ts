/* =========================================================
   ORGAAA · ESTADO DE PANTALLA (no se guarda)
   Lo que dura solo mientras la página está abierta: ruta actual, toast, panel, modal,
   isla, tutorial, chat en curso y la IA de Claude (si la página corre dentro de Claude).
   ========================================================= */
import { createStore } from './createStore';
import type { RouteName } from '@/lib/routes';
import type { InboxMsg } from './types';

// Panel lateral (drawer): qué se muestra adentro.
export type DrawerState = { kind: 'task'; id: string; learned?: string } | null;
// Modal: qué ventana está abierta. cls = clase extra ('wide', etc.).
export type ModalState =
  | { kind: 'connect'; k: string }
  | { kind: 'share' }
  | { kind: 'tour' }
  | { kind: string; [p: string]: unknown }
  | null;

// sampleFn = la IA de Claude (solo dentro de Claude). Tiene .json() para pedir JSON.
export type SampleFn = ((prompt: string, opts?: Record<string, unknown>) => Promise<{ text?: string }>) & {
  json: (prompt: string, opts?: Record<string, unknown>) => Promise<any>;
};
export type Dict = {
  start?: () => void;
  stop?: () => void;
  onPartial: (cb: (e: { text: string }) => void) => void;
  onFinal: (cb: (e: { text: string }) => void) => void;
  onState: (cb: (e: { state: string }) => void) => void;
  [k: string]: unknown;
};

export interface UIState {
  hydrated: boolean; // ya leímos localStorage
  route: RouteName; // pantalla actual
  toast: { msg: string; n: number } | null; // n cambia en cada toast para reiniciar la animación
  flash: { src: string; text: string; until: number } | null; // aviso temporal en la isla
  drawer: DrawerState;
  modal: ModalState;
  coachI: number; // paso del tutorial (-1 = apagado)
  closing: string[]; // ids de tareas que se están tachando (animación de 650 ms)
  advBusy: string | null; // id de la tarea que está pidiendo consejo a la IA
  reorgBusy: boolean;
  // Chat con Orga en curso (lo que NO se guarda).
  orga: { listening: boolean; busy: boolean; partial: string; err: string; claude: boolean };
  ai: { sample: SampleFn | null; dict: Dict | null };
  // WhatsApp real (con sesión). modo: 'demo' = sin sesión o sin servidor → todo como antes.
  wa: { modo: 'desconocido' | 'demo' | 'real'; vinculado: boolean; ultimos4: string | null };
  // "Te escribieron" real (de /api/inbox). null = modo demo: se usa S.inbox como siempre.
  inboxReal: InboxMsg[] | null;
}

const ui = createStore<UIState>({
  hydrated: false,
  route: 'bienvenida',
  toast: null,
  flash: null,
  drawer: null,
  modal: null,
  coachI: -1,
  closing: [],
  advBusy: null,
  reorgBusy: false,
  orga: { listening: false, busy: false, partial: '', err: '', claude: false },
  ai: { sample: null, dict: null },
  wa: { modo: 'desconocido', vinculado: false, ultimos4: null },
  inboxReal: null,
});

export const UI = ui.get;
export const setUI = ui.set;
export const useUI = ui.use;

let tt: ReturnType<typeof setTimeout> | undefined;
// toast() muestra un mensajito abajo por 2.3 segundos.
export function toast(msg: string) {
  setUI((u) => {
    u.toast = { msg, n: (u.toast?.n || 0) + 1 };
  });
  clearTimeout(tt);
  tt = setTimeout(() => setUI((u) => void (u.toast = null)), 2300);
}
// openDrawer() abre el panel lateral derecho (detalle de tarea).
export const openDrawer = (d: NonNullable<DrawerState>) => setUI((u) => void (u.drawer = d));
// openModal() abre una ventana al centro (permisos, compartir, recorrido).
export const openModal = (m: NonNullable<ModalState>) => setUI((u) => void (u.modal = m as any));
// closeAll() cierra panel, modal y el fondo oscuro.
export const closeAll = () =>
  setUI((u) => {
    u.drawer = null;
    u.modal = null;
  });
