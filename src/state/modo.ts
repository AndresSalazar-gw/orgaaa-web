/* =========================================================
   ORGAAA · MODO DE LA APP: demo o cuenta real
   - Demo (sin usuario de Clerk): todo como siempre, seed + localStorage 'orgaaa_web_v1'.
     Nunca se habla con el servidor.
   - Cuenta (con usuario de Clerk): la verdad está en la base. Lo local es solo una copia para
     dibujar rápido, guardada aparte por usuario ('orgaaa_cuenta_v1:<userId>'), así nunca se
     mezcla con la demo ni con otra cuenta.
   No importa nada del store (lo usan store.ts y core.ts sin crear ciclos).
   ========================================================= */
import { ZONA_POR_DEFECTO } from '@/server/tareas/fechas';

let cuenta: string | null = null;
let zona = ZONA_POR_DEFECTO;

// cuentaActiva() = userId de Clerk si estamos en modo cuenta; null en demo.
export const cuentaActiva = () => cuenta;
export const setCuentaActiva = (id: string | null) => {
  cuenta = id;
  if (!id) zona = ZONA_POR_DEFECTO;
};

// Zona horaria de la cuenta (la manda el servidor; por ahora siempre America/El_Salvador).
export const zonaCuenta = () => zona;
export const setZonaCuenta = (tz: string) => {
  zona = tz || ZONA_POR_DEFECTO;
};

export const claveCache = (userId: string) => 'orgaaa_cuenta_v1:' + userId;
export const claveCola = (userId: string) => 'orgaaa_cola_v1:' + userId;
