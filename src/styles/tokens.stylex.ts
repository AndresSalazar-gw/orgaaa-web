/* =========================================================
   ORGAAA · TOKENS (StyleX)
   Este es el único archivo que tiene que tocar branding.
   Cambiá colores, fuentes y radios aquí y se actualiza todo.
   Uso: import { colors } from '@/styles/tokens.stylex'; → color: colors.orange
   ========================================================= */
import * as stylex from '@stylexjs/stylex';

// Colores de marca, del producto (oscuro) y de la Libreta.
export const colors = stylex.defineVars({
  orange: '#ef7a35',
  lime: '#d8f35b',
  pink: '#ff6fcf',
  yellow: '#ffe45c',
  blue: '#7fb8ff',
  bg: '#050505',
  tx: '#f5f5f7',
  mu: 'rgba(245, 245, 247, 0.55)',
  fa: 'rgba(245, 245, 247, 0.32)',
  line: 'rgba(255, 255, 255, 0.1)',
  paper: '#f3eee3',
  paperInk: '#1d2a4a',
  paperRed: '#c0392b',
});

// Fuentes: las variables --font-* las crea next/font en app/layout.tsx.
export const fonts = stylex.defineVars({
  sans: "var(--font-geist), 'Geist', Inter, system-ui, sans-serif",
  cond: "var(--font-cond), 'Big Shoulders Display', Impact, sans-serif",
  hand: "var(--font-hand), 'Caveat', cursive",
  // Big Shoulders trae un eje de tamaño óptico (opsz 10–72). En 72 se ve como la vieja
  // "Big Shoulders Display": letras más angostas y livianas (el "AAA" delgado del logo).
  condVariation: "'opsz' 72",
});

// Vidrio (glassmorphism).
export const glass = stylex.defineVars({
  bg: 'linear-gradient(155deg, rgba(255, 255, 255, 0.11), rgba(255, 255, 255, 0.035) 60%)',
  border: '1px solid rgba(255, 255, 255, 0.13)',
  // Solo el color del borde: StyleX 0.19 descarta el atajo "border", así que se usa
  // borderWidth + borderStyle + borderColor con este valor.
  borderColor: 'rgba(255, 255, 255, 0.13)',
  shadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 24px 50px -20px rgba(0, 0, 0, 0.6)',
  blur: 'blur(26px) saturate(150%)',
});

// Radios y medidas del layout web.
export const sizes = stylex.defineVars({
  rHero: '28px',
  rRow: '20px',
  rSheet: '32px',
  side: '248px',
  rail: '340px',
});
