/* =========================================================
   ORGAAA · ESTADO GUARDADO (S)
   S guarda TODO lo que la app sabe: tareas, workspaces, perfil, etc.
   - S()            → lee el estado actual (en acciones, fuera de React).
   - setS(d => …)   → cambia el estado y lo guarda solo.
   - useS(s => …)   → hook para leer en componentes.
   Dónde se guarda depende del modo (ver modo.ts):
   - demo   → localStorage 'orgaaa_web_v1', la misma clave de siempre.
   - cuenta → localStorage 'orgaaa_cuenta_v1:<userId>' (copia local; la verdad está en la base
              y la sincroniza src/state/sync.ts).
   ========================================================= */
import { createStore } from './createStore';
import { claveCache, cuentaActiva, setCuentaActiva } from './modo';
import type { AppState } from './types';
import { KEY, seed } from '@/lib/data';

// save() guarda el estado en localStorage como texto (JSON) para que no se pierda al recargar.
const save = (s: AppState) => {
  try {
    const cuenta = cuentaActiva();
    localStorage.setItem(cuenta ? claveCache(cuenta) : KEY, JSON.stringify(s));
  } catch {}
};

const store = createStore<AppState>(seed(), save);

export const S = store.get;
export const setS = store.set;
export const useS = store.use;
export const subscribeS = store.subscribe;
// replaceS() cambia todo el estado de una vez (lo usa la sincronización con la base).
export const replaceS = store.replace;

// loadS() lee lo guardado de la DEMO en el navegador. Si no hay nada (o es de otra versión), usa seed().
// Se llama al arrancar (ver src/chrome/Providers.tsx) y al salir de una cuenta.
export function loadS() {
  let saved: AppState | null = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {}
  store.replace(saved && saved.v === 1 ? saved : seed());
}

// resetS() vuelve a la demo desde cero. Si había una cuenta abierta, primero sale de ella
// (así reiniciar la demo nunca toca la base).
export function resetS() {
  setCuentaActiva(null);
  store.replace(seed());
}
