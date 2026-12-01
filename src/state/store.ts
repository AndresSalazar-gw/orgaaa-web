/* =========================================================
   ORGAAA · ESTADO GUARDADO (S)
   S guarda TODO lo que la app sabe: tareas, workspaces, perfil, etc.
   Se guarda en localStorage con la misma clave de siempre ('orgaaa_web_v1').
   - S()            → lee el estado actual (en acciones, fuera de React).
   - setS(d => …)   → cambia el estado y lo guarda solo.
   - useS(s => …)   → hook para leer en componentes.
   ========================================================= */
import { createStore } from './createStore';
import type { AppState } from './types';
import { KEY, seed } from '@/lib/data';

// save() guarda el estado en localStorage como texto (JSON) para que no se pierda al recargar.
const save = (s: AppState) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
};

const store = createStore<AppState>(seed(), save);

export const S = store.get;
export const setS = store.set;
export const useS = store.use;
export const subscribeS = store.subscribe;

// loadS() lee lo guardado en el navegador. Si no hay nada (o es de otra versión), usa seed().
// Se llama UNA vez al arrancar, en el navegador (ver src/app/Providers.tsx).
export function loadS() {
  let saved: AppState | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {}
  store.replace(saved && saved.v === 1 ? saved : seed());
}

// resetS() vuelve a la demo desde cero.
export function resetS() {
  store.replace(seed());
}
