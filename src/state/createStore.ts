/* =========================================================
   Mini "store" (almacén de estado) para React.
   - get()        → lee el estado actual (fuera de React, por ejemplo en acciones).
   - set(fn)      → cambia el estado "mutando" un borrador (immer crea la copia nueva).
   - use(sel)     → hook de React: el componente se vuelve a dibujar cuando cambia lo que selecciona.
   Patrón: clic → acción → set(...) → React redibuja solo lo que cambió.
   ========================================================= */
import { produce, type Draft } from 'immer';
import { useSyncExternalStore } from 'react';

export function createStore<T extends object>(initial: T, onChange?: (s: T) => void) {
  let state = initial;
  const subs = new Set<() => void>();
  const get = () => state;
  const set = (fn: (draft: Draft<T>) => void) => {
    const next = produce(state, fn);
    if (next === state) return;
    state = next;
    onChange?.(state);
    subs.forEach((s) => s());
  };
  // replace() cambia TODO el estado de una vez (por ejemplo al cargar de localStorage).
  const replace = (next: T) => {
    state = next;
    onChange?.(state);
    subs.forEach((s) => s());
  };
  const subscribe = (cb: () => void) => {
    subs.add(cb);
    return () => subs.delete(cb);
  };
  function use(): T;
  function use<R>(sel: (s: T) => R): R;
  function use<R>(sel?: (s: T) => R) {
    const pick = () => (sel ? sel(state) : state);
    return useSyncExternalStore(subscribe, pick, pick);
  }
  return { get, set, replace, subscribe, use };
}
