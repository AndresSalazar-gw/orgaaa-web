/* =========================================================
   ORGAAA · RUTAS
   Cada pantalla es una ruta de Next.js: /hoy, /semana, /orga…
   guard() protege rutas: sin sesión → bienvenida; sin onboarding → intro.
   go() navega desde cualquier lugar (también desde acciones fuera de React).
   ========================================================= */
import { S } from '@/state/store';
import { UI, closeAll, setUI } from '@/state/ui';

// Pantallas de entrada (antes de iniciar sesión).
export const ENTRY = ['bienvenida', 'iniciar-sesion', 'registro', 'google', 'intro', 'crear-perfil'] as const;
// Pantallas de la app (con barra lateral).
export const APP = [
  'hoy',
  'semana',
  'orga',
  'cuenta',
  'cuenta-menu',
  'resumen',
  'progreso',
  'conexiones',
  'widgets',
  'plan',
  'recap',
  'nuevo-workspace',
] as const;
// Pantallas que viven dentro de Cuenta (panel de la derecha en escritorio).
export const CUENTA = ['cuenta', 'resumen', 'progreso', 'conexiones', 'widgets', 'plan', 'recap'] as const;

export type EntryRoute = (typeof ENTRY)[number];
export type AppRoute = (typeof APP)[number];
export type RouteName = EntryRoute | AppRoute;

export const isEntry = (r: string): r is EntryRoute => (ENTRY as readonly string[]).includes(r);
export const isApp = (r: string): r is AppRoute => (APP as readonly string[]).includes(r);

// guard() decide a qué pantalla ir de verdad.
export function guard(r: string): RouteName {
  const s = S();
  if (!isEntry(r) && !isApp(r)) r = s.authed ? 'hoy' : 'bienvenida';
  if (isApp(r) && !s.authed) r = 'bienvenida';
  if (isApp(r) && !s.onboarded) r = 'intro';
  if (r === 'nuevo-workspace' && !s.nw) r = 'cuenta';
  return r as RouteName;
}

// El "navegador" real lo registra Providers con el router de Next.js.
let nav: (path: string) => void = () => {};
export const setNavigator = (fn: (path: string) => void) => {
  nav = fn;
};

// go() navega a otra pantalla: pasa por guard(), cierra capas y cambia la URL.
export function go(r: string) {
  const to = guard(r);
  const from = UI().route;
  setUI((u) => {
    u.route = to;
    u.drawer = null;
    u.modal = null;
  });
  if (to !== from) {
    nav('/' + to);
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  return to;
}
export { closeAll };
