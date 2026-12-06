/* Estilos StyleX de los tachones (traducción de .ink, svg.sk, .scrib, .sktabs, .handring, fondos). */
import * as stylex from '@stylexjs/stylex';
import { colors } from '@/styles/tokens.stylex';

// Keyframes draw y fadein declarados aquí; StyleX no resuelve keyframes de un .ts ajeno.
const drawKf = stylex.keyframes({
  to: { strokeDashoffset: 0 },
});
const fadeinKf = stylex.keyframes({
  to: { opacity: 1 },
});

export const st = stylex.create({
  // .ink
  ink: {
    position: 'relative',
    display: 'inline-block',
  },
  // .wlogo
  wlogo: {
    position: 'relative',
    display: 'inline-block',
  },
  // .wlogo .scrib
  scrib: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    zIndex: 0,
  },
  // .welcome .logo.huge { position, z-index } — el tamaño lo pone Logo
  logoLayer: {
    position: 'relative',
    zIndex: 1,
  },
  // .brandside .bscrib
  bscrib: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
  },
  // .art
  art: {
    width: '100%',
    height: '100%',
  },
  // .art.rough
  artRough: {
    width: '100%',
    height: '100%',
    display: 'grid',
    placeItems: 'center',
  },
  // .artsvg
  artSvg: {
    width: '88%',
    height: '88%',
    overflow: 'visible',
  },
  // .art .scrib
  scribPath: {
    strokeDasharray: 900,
    strokeDashoffset: 900,
    animationName: drawKf,
    animationDuration: '1.4s',
    animationTimingFunction: 'ease',
    animationFillMode: 'forwards',
  },
  // .art .line
  line: {
    opacity: 0,
    animationName: fadeinKf,
    animationDuration: '0.4s',
    animationTimingFunction: 'ease',
    animationFillMode: 'forwards',
  },
  // delay del fadein de cada renglón del chaos (antes style="animation-delay")
  lineDelay: (s: string) => ({
    animationDelay: s,
  }),
  // .donemark
  donemark: {
    width: 120,
    height: 120,
    marginTop: 0,
    marginRight: 'auto',
    marginBottom: 14,
    marginLeft: 'auto',
  },
  // .rdeco
  rdeco: {
    position: 'absolute',
    right: -30,
    top: 110,
    width: 190,
    height: 190,
    pointerEvents: 'none',
    opacity: 0.9,
  },
  // .sktabs
  sktabs: {
    position: 'relative',
    display: 'flex',
    gap: 4,
  },
  // .sktabs button
  tabBtn: {
    fontSize: 17,
    fontWeight: 500,
    padding: '6px 12px 10px',
    color: colors.fa,
    transition: 'color 0.2s',
  },
  // .sktabs button.on
  tabOn: {
    color: '#fff',
  },
  // .sktabs .skline
  skline: {
    position: 'absolute',
    left: 0,
    bottom: 2,
    height: 12,
    pointerEvents: 'none',
  },
  // .handring
  handring: {
    position: 'relative',
    width: 220,
    height: 220,
  },
  // .handring .hr
  hr: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    overflow: 'visible',
  },
  // .handring .center
  center: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // .handring .center b
  centerN: {
    fontSize: 48,
    fontWeight: 500,
    letterSpacing: '-0.04em',
    lineHeight: 1,
  },
  // .handring .center .label (mismo que .label de base.css)
  centerDe: {
    fontSize: 12,
    color: colors.mu,
    lineHeight: 1.35,
  },
  // body.bg-manchas/tinta .fx .mm
  mm: {
    display: 'block',
    position: 'absolute',
    inset: 0,
  },
  // .mmsvg
  mmsvg: {
    width: '100%',
    height: '100%',
    filter: 'blur(34px)',
    opacity: 0.55,
  },
  // .tintasvg — muy tenue (antes 0.22): acompaña, no compite con el contenido.
  tintasvg: {
    width: '100%',
    height: '100%',
    opacity: 0.15,
  },
});

// applyX() pone las clases StyleX en un nodo creado a mano (svg de rough.js).
export function applyX(el: Element, ...styles: Array<stylex.StyleXStyles | false | null | undefined>) {
  const p = stylex.props(...styles);
  if (p.className) {
    const prev = el.getAttribute('class') || '';
    el.setAttribute('class', [prev, p.className].filter(Boolean).join(' '));
  }
  if (p.style) Object.assign((el as HTMLElement | SVGElement).style, p.style);
}
