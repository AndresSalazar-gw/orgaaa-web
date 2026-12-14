/* =========================================================
   ORGAAA · RUTAS
   Cada pantalla es una ruta de Next.js: /hoy, /semana, /orga…
   guard() protege rutas: sin sesión → bienvenida; con sesión no vuelve al login; sin onboarding → intro.
   El registro público está cerrado: /registro lleva a la bienvenida, que ahora es la landing ("/").
   go() navega desde cualquier lugar (también desde acciones fuera de React).
   ========================================================= */
import { S } from '@/state/store';
import { UI, closeAll, setUI } from '@/state/ui';

// Pantallas de entrada (antes de iniciar sesión).
export const ENTRY = ['bienvenida', 'iniciar-sesion', 'registro', 'sso-callback', 'intro', 'crear-perfil', 'lista-espera'] as const;
// Pantallas que no tienen sentido con la sesión abierta.
const SIGNED_OUT_ONLY: readonly string[] = ['bienvenida', 'iniciar-sesion', 'registro', 'lista-espera'];
// Onboarding: solo con la sesión abierta.
const ONBOARDING: readonly string[] = ['intro', 'crear-perfil'];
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
  if ((isApp(r) || ONBOARDING.includes(r)) && !s.authed) r = 'bienvenida';
  // El registro público está cerrado: se entra por la lista de espera (landing).
  if (r === 'registro') r = s.authed ? 'hoy' : 'bienvenida';
  if (s.authed && SIGNED_OUT_ONLY.includes(r)) r = 'hoy';
  if (isApp(r) && !s.onboarded) r = 'intro';
  if (r === 'nuevo-workspace' && !s.nw) r = 'cuenta';
  return r as RouteName;
}

// rutaUrl() = la URL de una pantalla. La bienvenida ahora es la landing pública ("/").
export const rutaUrl = (r: RouteName): string => (r === 'bienvenida' ? '/' : '/' + r);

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
    nav(rutaUrl(to));
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  }
  return to;
}
export { closeAll };
