/* =========================================================
   ORGAAA · ÍCONOS
   Los mismos SVG de línea que en la versión sin React (I.daily, I.mic, I.check…).
   Geometría idéntica; atributos en camelCase de React.
   ========================================================= */
import type { ReactElement } from 'react';

// I = mapa de íconos en JSX para reutilizarlos en botones y barras.
export const I = {
  daily: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  mic: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  ),
  // Garabato de Orga: el mismo trazo enrulado del ícono de la app, en el color del botón.
  // Se usa en el botón "Hey Orga" de la barra lateral y de la barra de Hoy.
  garabato: (
    <svg viewBox="0 0 20 21" fill="none" stroke="currentColor" strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.9,9.1 15.6,10.3 15.7,11.6 16.0,12.8 15.9,14.1 15.7,15.1 15.1,16.4 14.5,17.0 13.8,18.0 12.9,18.7 11.9,19.0 10.7,19.3 9.6,19.3 8.3,19.3 7.2,18.6 5.9,18.2 5.1,17.3 4.0,16.5 3.0,15.7 2.4,14.5 2.2,13.2 1.7,12.1 1.7,10.9 1.6,9.8 2.1,8.5 2.4,7.3 3.3,6.6 4.1,5.7 5.1,4.9 6.1,4.3 7.3,4.1 8.5,3.8 9.8,3.8 10.9,4.0 12.0,4.4 13.2,4.9 14.1,5.7 14.8,6.5 15.4,7.4 17.0,8.4 17.2,9.5 17.4,10.5 17.6,11.5 17.2,12.6 16.8,13.7 16.1,14.8 15.6,15.6 14.8,16.3 13.7,16.6 12.7,17.0 11.7,17.1 10.7,17.3 9.7,17.4 8.7,17.0 7.8,16.7 7.2,16.3 6.6,15.5 6.1,14.7 5.3,14.0 5.3,12.9 5.0,11.9 4.8,11.0 5.1,10.1 5.3,9.1 5.6,8.1 5.9,7.4 6.6,6.9 7.2,6.0 7.9,5.6 8.7,5.6 9.4,5.0 10.2,5.0 11.1,5.4 11.7,5.6 12.7,6.1 13.1,6.7 14.0,7.2 14.3,8.1 14.9,8.9 15.2,9.8 15.2,10.9 15.7,11.8 15.5,12.9 15.4,13.6 15.1,14.4 14.7,15.4 14.3,16.3 13.6,16.5 12.9,16.9 12.2,17.4 11.4,17.5 10.5,17.5 9.6,17.2 8.9,17.0 8.2,16.5 7.3,15.7 6.4,15.1 6.1,14.1 5.2,13.3 4.7,12.2 4.5,11.2 4.4,10.0 4.4,8.8 4.9,7.9 5.3,6.9 5.7,6.1 6.1,4.9 7.1,4.6 7.9,3.9 8.9,3.7 10.0,3.6 11.0,3.5 12.1,3.9 13.0,4.5 14.3,4.8 15.0,5.7 16.0,6.7 16.5,7.8 16.1,7.7 16.6,8.8 17.0,10.0 16.8,11.4 16.4,12.5 16.1,13.7 15.6,15.1 15.0,16.0 14.1,16.9 13.1,17.5 11.9,17.8 10.7,18.0 9.5,18.1 8.3,18.0 7.0,17.6 5.9,17.1 4.8,16.3 4.0,15.2 3.0,14.3 2.7,12.9 2.2,11.7 1.8,10.4 1.7,9.1 2.2,7.8 2.3,6.7 2.7,5.3 3.5,4.2 4.4,3.5 5.3,2.7 6.4,2.3 7.5,1.9 8.6,1.9 9.8,2.0 10.9,2.1 11.8,2.7 13.0,3.5 13.5,4.2 14.2,5.4 15.0,6.4 16.1,8.9 16.8,10.0 16.5,11.3 16.7,12.4 16.6,13.7 16.1,14.6 15.6,15.8 15.1,16.5 14.4,17.3 13.6,17.8 12.7,17.9 11.9,18.2 11.0,18.2 10.1,17.8 9.2,17.6 8.2,16.9 7.4,16.2 6.9,15.5 6.2,14.6 5.7,13.6 5.3,12.6 5.1,11.6 5.0,10.5 5.1,9.4 5.3,8.7 5.6,7.8 6.0,6.7 6.5,6.4 7.2,5.8 7.7,5.2 8.5,5.2 9.3,5.2 10.1,5.1 10.8,5.4 11.7,5.8 12.4,6.3 13.0,6.8 13.8,7.4 14.6,8.2 15.0,8.2" />
    </svg>
  ),
  user: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  checkL: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  back: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  ),
  x: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  chev: (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
  ),
  cards: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="4" y="3.5" width="16" height="10" rx="2.5" />
      <path d="M4 17.5h16M4 20.5h10" strokeLinecap="round" />
    </svg>
  ),
  kanban: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3.5" y="4" width="5" height="16" rx="1.5" />
      <rect x="10" y="4" width="5" height="11" rx="1.5" />
      <rect x="16.5" y="4" width="4" height="7" rx="1.5" />
    </svg>
  ),
  libreta: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  ),
  spark: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  later: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  prog: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12H12z" fill="currentColor" />
    </svg>
  ),
  plan: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v10M8.5 10.5h7" />
    </svg>
  ),
  recap: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19V5M4 19h16" />
      <path d="M7 15l4-5 3 3 5-7" />
    </svg>
  ),
  mcp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </svg>
  ),
  wid: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="13" y="3" width="8" height="8" rx="2" />
      <rect x="3" y="13" width="18" height="8" rx="2" />
    </svg>
  ),
  clock: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  google: (
    <svg viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-7.9z"
      />
      <path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"
      />
      <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9z" />
      <path
        fill="#EA4335"
        d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"
      />
    </svg>
  ),
} satisfies Record<string, ReactElement>;
