/* =========================================================
   ORGAAA · ESTILOS DEL CHAT (Hey Orga)
   Traducción de css/ de la versión sin React: voz.css (y el @media de 860px).
   Keyframes en este mismo archivo: StyleX 0.19 no deja importarlos.
   ========================================================= */
import * as stylex from '@stylexjs/stylex';
import { colors, glass } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';

// cmIn — burbuja del chat que entra desde abajo
const cmIn = stylex.keyframes({
  from: {
    opacity: 0,
    transform: 'translateY(8px)',
  },
});
// tdot — puntitos de “escribiendo…”
const tdot = stylex.keyframes({
  '50%': {
    transform: 'translateY(-5px)',
    opacity: 0.4,
  },
});
// vpulse — el micrófono late cuando Orga escucha
const vpulse = stylex.keyframes({
  '50%': {
    boxShadow: '0 0 0 12px rgba(239, 122, 53, 0.08)',
  },
});
// vbar — barritas de onda del micrófono
const vbar = stylex.keyframes({
  '50%': {
    height: '20px',
  },
});

export const st = stylex.create({
  /* Columna del chat: ocupa el alto de la pantalla y la conversación hace scroll por dentro. */
  // .chat
  chat: {
    maxWidth: '780px',
    margin: '0 auto',
    width: '100%',
    height: {
      default: 'calc(100dvh - 130px)',
      [MQ.phone]: 'calc(100dvh - 62px - 120px)',
    },
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  // .chat-hd
  hd: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  // .chat-hd b
  hdName: {
    display: 'block',
    fontSize: '18px',
  },
  // .chat-hd .sp
  sp: {
    flex: 1,
  },
  // "Nueva charla" en una sola línea: no se parte ni se achica (el texto de al lado sí puede achicarse).
  nuevaCharla: {
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  // .corb — "foto de perfil" de Orga: el garabato naranja sobre un círculo oscuro (antes, una esfera naranja).
  // Mismo tamaño que la esfera (30px; 40px en el encabezado) y el mismo resplandor naranja suave.
  corb: {
    flex: 'none',
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    backgroundColor: '#141414',
    color: colors.orange,
    boxShadow: '0 0 18px -4px rgba(239, 122, 53, 0.7)',
  },
  // .corb.sm
  corbSm: {
    width: '40px',
    height: '40px',
  },
  // El garabato adentro del círculo (≈70% del ancho).
  corbIcon: {
    width: '21px',
    height: '21px',
    display: 'block',
  },
  corbIconSm: {
    width: '28px',
    height: '28px',
  },
  // .chat-log
  log: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '6px 2px 10px',
    scrollBehavior: 'smooth',
  },
  // .cm
  cm: {
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-end',
    animationName: cmIn,
    animationDuration: '0.3s',
    animationTimingFunction: 'ease-out',
  },
  // .cm.yo
  cmYo: {
    justifyContent: 'flex-end',
  },
  // .bub
  bub: {
    maxWidth: {
      default: 'min(560px, 82%)',
      [MQ.phone]: '88%',
    },
    padding: '12px 16px',
    borderRadius: '20px',
    fontSize: {
      default: '15.5px',
      [MQ.phone]: '15px',
    },
    lineHeight: 1.5,
  },
  // .cm.bot .bub — vidrio
  bubBot: {
    backgroundImage: glass.bg,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: glass.borderColor,
    borderBottomLeftRadius: '6px',
    backdropFilter: glass.blur,
  },
  // .cm.yo .bub — naranja
  bubYo: {
    backgroundColor: colors.orange,
    color: '#111',
    borderBottomRightRadius: '6px',
    fontWeight: 500,
  },
  // .cm.yo .bub svg
  bubYoIcon: {
    width: '14px',
    height: '14px',
    margin: '0 6px -2px 0',
    opacity: 0.7,
  },
  // .bub.typing
  typing: {
    display: 'flex',
    gap: '5px',
    padding: '16px 18px',
  },
  // .bub.typing i
  tdot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: colors.mu,
    animationName: tdot,
    animationDuration: '1s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
  },
  // .bub.typing i:nth-child(2)
  tdot2: {
    animationDelay: '0.15s',
  },
  // .bub.typing i:nth-child(3)
  tdot3: {
    animationDelay: '0.3s',
  },
  // .citems, .cdraft
  citems: {
    display: 'grid',
    gap: '6px',
    marginTop: '12px',
  },
  // .ctask
  ctask: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '9px 12px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    fontSize: '14px',
  },
  // .ctask > span
  ctaskTitle: {
    flex: 1,
  },
  // .ctask > span (tareas reales: se tocan para abrir)
  ctaskTitleClick: {
    cursor: 'pointer',
  },
  // .ctask.done > span
  ctaskTitleDone: {
    textDecoration: 'line-through',
    textDecorationColor: colors.orange,
    color: colors.mu,
  },
  // .ctask em
  ctaskEm: {
    fontStyle: 'normal',
    color: colors.mu,
  },
  // .crazon
  crazon: {
    margin: '6px 0 0',
    fontSize: '13px',
    color: colors.mu,
  },
  // .ctask .cnum
  cnum: {
    width: '22px',
    height: '22px',
    flex: 'none',
    display: 'grid',
    placeItems: 'center',
    borderRadius: '50%',
    backgroundColor: colors.orange,
    color: colors.bg,
    fontSize: '12px',
    fontWeight: 700,
  },
  // .ctask.done .cnum
  cnumDone: {
    opacity: 0.4,
  },
  // .cbtns (versión de voz.css; pisa la del coach)
  cbtns: {
    display: 'flex',
    gap: '8px',
    marginTop: '6px',
  },
  // .cbtns .wbtn
  cbtnsWbtn: {
    padding: '10px 18px',
  },
  // .cdone
  cdone: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    marginTop: '6px',
    color: colors.lime,
    fontSize: '14px',
  },
  // .cdraft .fine
  draftFine: {
    margin: '2px 0 0',
    fontSize: '12px',
    color: colors.fa,
    textAlign: 'left',
  },
  // .csug
  csug: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    paddingLeft: {
      default: '40px',
      [MQ.phone]: 0,
    },
  },
  // .cerr
  cerr: {
    margin: '0 0 0 40px',
    fontSize: '14px',
    color: colors.yellow,
  },
  // .chat-in
  chatIn: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px',
    borderRadius: '999px',
  },
  // .chat-in input
  chatInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'transparent',
    backgroundImage: 'none',
    borderWidth: 0,
    outline: 'none',
    color: colors.tx,
    font: 'inherit',
    fontSize: '16px',
    padding: '8px 4px',
    '::placeholder': {
      color: colors.fa,
    },
  },
  // .cmic, .csend
  roundBtn: {
    flex: 'none',
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
  },
  // .cmic — micrófono de la caja de texto: en reposo solo contorno naranja (el naranja lleno
  // de la barra de abajo ya marca que estás en Hey Orga; así no compiten dos naranjas).
  // Contorno con sombra interior (Chrome redondea border-width).
  cmic: {
    backgroundColor: 'transparent',
    boxShadow: `inset 0 0 0 1.5px ${colors.orange}`,
    color: colors.orange,
    transition: 'background-color 0.2s ease, color 0.2s ease',
  },
  // .chat-in.on .cmic — escuchando: se llena de naranja y late con el halo.
  cmicOn: {
    backgroundColor: colors.orange,
    color: '#111',
    animationName: vpulse,
    animationDuration: '1.2s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
    boxShadow: '0 0 0 6px rgba(239, 122, 53, 0.25)',
  },
  // .csend
  csend: {
    backgroundColor: {
      default: 'rgba(255, 255, 255, 0.1)',
      ':hover': 'rgba(255, 255, 255, 0.18)',
    },
  },
  // .cmic svg, .csend svg
  btnIcon: {
    width: '20px',
    height: '20px',
  },
  // .vbars
  vbars: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    height: '22px',
  },
  // .vbars b
  vbar: {
    width: '3px',
    height: '6px',
    borderRadius: '3px',
    backgroundColor: '#111',
    animationName: vbar,
    animationDuration: '0.9s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
  },
  // .vbars b:nth-child(2/3/4)
  vbar2: { animationDelay: '0.12s' },
  vbar3: { animationDelay: '0.24s' },
  vbar4: { animationDelay: '0.36s' },
});
