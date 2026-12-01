/* =========================================================
   RELOJ COMPARTIDO
   useNow() devuelve Date.now() y vuelve a dibujar el componente cada segundo.
   Úsalo SOLO en componentes chicos que muestran tiempo (isla, temporizador, anillo, barra),
   así no se redibuja toda la app cada segundo.
   ========================================================= */
import { useSyncExternalStore } from 'react';

let now = Date.now();
const subs = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(cb: () => void) {
  subs.add(cb);
  if (!timer)
    timer = setInterval(() => {
      now = Date.now();
      subs.forEach((s) => s());
    }, 1000);
  return () => {
    subs.delete(cb);
    if (!subs.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}
export const useNow = () => useSyncExternalStore(subscribe, () => now, () => now);
