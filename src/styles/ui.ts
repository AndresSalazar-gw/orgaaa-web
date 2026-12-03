/* =========================================================
   ORGAAA · ESTILOS COMPARTIDOS (StyleX)
   Un key por cada clase reutilizable de css/ de la versión sin React: base.css.
   Otros agentes: import { ui } from '@/styles/ui' y {...stylex.props(ui.glass, …)}.

   Keys → clase versión sin React:
   glass          .glass
   h1             h1                    (también font-size 36px en MQ.phone)
   h1Span         h1 span               (acento gris; aplicar en el <span> hijo)
   label          .label
   fine           .fine
   mu             .mu
   o              .o
   wbtn           .wbtn                 (:hover / :active / :disabled van adentro)
   wbtnFull       .wbtn.full
   kbtn           .kbtn
   gbtn           .gbtn                 (:hover adentro)
   gbtnBusy       .gbtn.busy
   gbtnIcon       .gbtn svg             (aplicar en el <svg> hijo, no hay descendientes)
   ib             .ib                   (:hover adentro)
   ibIcon         .ib svg               (aplicar en el <svg> hijo)
   link           .link
   chiprow        .chiprow
   chip           .chip                 (:hover adentro)
   chipOn         .chip.on
   dotc           .dotc
   dotcOn         .dotc.on
   inp            .inp                  (:focus y ::placeholder adentro)
   inpSm          .inp.sm
   badge          .badge
   badgeLime      .badge.lime
   badgeGhost     .badge.ghost
   wstag          .wstag                (el color vive en --c: style={{ ['--c']: hex }})
   wstagAsk       .wstag.ask
   xbtn           .xbtn
   stk            .stk
   sLime          .s-lime
   sLimeSmall     .s-lime small         (aplicar en el <small> hijo)
   sOval          .s-oval
   sBar           .s-bar
   sBarI          .s-bar i              (aplicar en el <i> hijo)
   sStar          .s-star
   dots           .dots::after          (el keyframe dots anima content; definido en el mismo archivo)

   Descendientes → estilo en el hijo (no stylex.when.ancestor):
   h1Span, gbtnIcon, ibIcon, sLimeSmall, sBarI, dots (::after del mismo nodo)

   Hover/focus/disabled van DENTRO del mismo key (:hover, :focus, :disabled, ::placeholder).
   .chk:hover svg vive en Chk.tsx con stylex.when.ancestor(':hover') + defaultMarker().

   NO están acá (otro agente / el componente dueño):
   .fx .island .toast .scrim .drawer .modal .coach .demo-nav
   .logo .sq .av .wsico .dotai .chk kbd  → componentes en src/components/

   Restyles de contexto que NO copiamos (el dueño de la pantalla pasa xstyle):
   .cbtns .wbtn · .cdraft .fine · .optsw .label · .pv.mail .label
   .welcome.opt-* .logo (color) · .brandside.opt-b .logo (color)
   .entry .sq · .side .me .av · .acc-h .av · .oauth .apps .sq · .art.apps .sq
   .nav button kbd · .ctask .chk (20px → <Chk size="sm" />)
   ========================================================= */
import * as stylex from '@stylexjs/stylex';
import { colors, fonts, glass, sizes } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';

// Keyframe local de los puntitos: StyleX 0.19 no deja importar keyframes
// a stylex.create() desde otro archivo (hace falta el mismo módulo).
const dotsKf = stylex.keyframes({
  '0%': { content: '""' },
  '25%': { content: '"."' },
  '50%': { content: '".."' },
  '75%': { content: '"..."' },
});

export const ui = stylex.create({
  /* Vidrio */
  glass: {
    backgroundImage: glass.bg,
    backdropFilter: glass.blur,
    // border separado: StyleX 0.19 descarta el atajo "border".
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: glass.borderColor,
    boxShadow: glass.shadow,
    borderRadius: sizes.rHero,
  },

  /* Texto */
  h1: {
    fontWeight: 500,
    fontSize: { default: '44px', [MQ.phone]: '36px' },
    lineHeight: 1,
    letterSpacing: '-0.045em',
  },
  // Acento gris del h1: <h1>Iniciar<br /><span {...stylex.props(ui.h1Span)}>sesión.</span></h1>
  h1Span: {
    color: colors.mu,
  },
  label: {
    fontSize: '12px',
    color: colors.mu,
    lineHeight: 1.35,
  },
  fine: {
    fontSize: '12.5px',
    color: colors.mu,
    textAlign: 'center',
    marginTop: '16px',
  },
  mu: {
    color: colors.mu,
  },
  o: {
    color: colors.orange,
    fontVariantNumeric: 'tabular-nums',
  },

  /* Botones */
  wbtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    borderRadius: '99px',
    padding: '15px 22px',
    fontWeight: 600,
    fontSize: '15px',
    backgroundColor: '#fff',
    color: '#111',
    transition: 'transform 0.12s, opacity 0.2s',
    transform: {
      default: 'none',
      ':hover': 'translateY(-1px)',
      ':active': 'scale(0.98)',
    },
    opacity: { ':disabled': 0.4 },
    pointerEvents: { ':disabled': 'none' },
  },
  wbtnFull: {
    width: '100%',
  },
  kbtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    borderRadius: '99px',
    padding: '15px 22px',
    fontWeight: 600,
    fontSize: '15px',
    backgroundColor: '#111',
    color: '#fff',
  },
  gbtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    borderRadius: '99px',
    padding: '11px 16px',
    fontWeight: 600,
    fontSize: '13.5px',
    color: '#fff',
    transition: 'transform 0.12s, background 0.2s',
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.14)' },
  },
  gbtnBusy: {
    opacity: 0.5,
    pointerEvents: 'none',
  },
  // .gbtn svg — poner en el ícono hijo, no en el botón
  gbtnIcon: {
    width: '16px',
    height: '16px',
  },
  ib: {
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    color: '#fff',
    flex: 'none',
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.12)' },
  },
  // .ib svg — poner en el ícono hijo
  ibIcon: {
    width: '18px',
    height: '18px',
  },
  link: {
    fontSize: '14px',
    color: colors.mu,
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
  },

  /* Chips */
  chiprow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  chip: {
    padding: '10px 15px',
    borderRadius: '99px',
    fontSize: '13.5px',
    fontWeight: 500,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: {
      default: 'rgba(255, 255, 255, 0.16)',
      ':hover': 'rgba(255, 255, 255, 0.4)',
    },
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    transition: 'all 0.15s',
  },
  chipOn: {
    backgroundColor: '#fff',
    color: '#111',
    // .chip.on viene después de .chip:hover: el borde blanco gana también en hover
    borderColor: {
      default: '#fff',
      ':hover': '#fff',
    },
  },
  dotc: {
    width: '30px',
    height: '30px',
    borderRadius: '50%',
    borderWidth: '2px',
    borderStyle: 'solid',
    borderColor: 'transparent',
    boxShadow: '0 0 0 2px rgba(255, 255, 255, 0.08)',
  },
  dotcOn: {
    boxShadow: '0 0 0 2px #fff',
    borderColor: '#050505',
  },

  /* Inputs */
  inp: {
    width: '100%',
    padding: '15px 18px',
    borderRadius: '18px',
    fontSize: '16px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: {
      default: 'rgba(255, 255, 255, 0.14)',
      ':focus': 'rgba(255, 255, 255, 0.4)',
    },
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    outline: 'none',
    '::placeholder': {
      color: colors.fa,
    },
  },
  inpSm: {
    padding: '12px 15px',
    fontSize: '14px',
  },

  /* Badge / tag de workspace */
  badge: {
    fontSize: '11px',
    fontWeight: 700,
    padding: '4px 9px',
    borderRadius: '99px',
    backgroundColor: colors.orange,
    color: '#111',
  },
  badgeLime: {
    backgroundColor: colors.lime,
  },
  badgeGhost: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: colors.mu,
  },
  // Color del workspace: style={{ ['--c']: '#EF7A35' } as React.CSSProperties}
  wstag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 10px',
    borderRadius: '99px',
    fontSize: '11.5px',
    fontWeight: 600,
    whiteSpace: 'nowrap',
    backgroundColor: 'color-mix(in srgb, var(--c) 22%, transparent)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'color-mix(in srgb, var(--c) 60%, transparent)',
    color: '#fff',
  },
  wstagAsk: {
    // .wstag.ask pone --c:#888 y borde punteado
    '--c': '#888',
    borderStyle: 'dashed',
  },

  /* Cerrar (posición; suele ir con ui.ib) */
  xbtn: {
    position: 'absolute',
    top: '14px',
    right: '14px',
  },

  /* Stickers de marca */
  stk: {
    position: 'absolute',
    zIndex: 1,
    fontFamily: fonts.cond,
    // Tamaño óptico 72 = el corte "Display" angosto de la versión vieja.
    fontVariationSettings: fonts.condVariation,
    fontWeight: 900,
    textTransform: 'uppercase',
    lineHeight: 0.88,
    color: '#111',
    filter: 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.18))',
    pointerEvents: 'none',
  },
  sLime: {
    backgroundColor: colors.lime,
    padding: '9px 14px 10px',
    fontSize: '24px',
    transform: 'rotate(-9deg)',
    borderRadius: '4px',
    textAlign: 'center',
  },
  // .s-lime small — poner en el <small> hijo
  sLimeSmall: {
    display: 'block',
    fontSize: '13px',
    fontWeight: 800,
  },
  sOval: {
    backgroundColor: colors.pink,
    borderWidth: '3px',
    borderStyle: 'solid',
    borderColor: '#111',
    borderRadius: '999px',
    padding: '14px 28px',
    fontSize: '26px',
    transform: 'rotate(14deg)',
  },
  sBar: {
    backgroundColor: '#fff',
    padding: '9px 13px',
    transform: 'rotate(-6deg)',
    fontSize: '13px',
    letterSpacing: '0.2em',
    textAlign: 'center',
  },
  // .s-bar i — poner en el <i> hijo (las rayitas del código de barras)
  sBarI: {
    display: 'block',
    width: '130px',
    height: '32px',
    marginBottom: '5px',
    backgroundImage: `repeating-linear-gradient(
      90deg,
      #111 0 2px,
      transparent 2px 4px,
      #111 4px 7px,
      transparent 7px 9px,
      #111 9px 10px,
      transparent 10px 13px
    )`,
  },
  sStar: {
    fontSize: '90px',
    color: '#111',
    fontFamily: fonts.sans,
    fontWeight: 300,
  },

  /* Puntos suspensivos animados: <span {...stylex.props(ui.dots)}>Pensando</span> */
  dots: {
    '::after': {
      content: '""',
      animationName: dotsKf,
      animationDuration: '1.2s',
      animationTimingFunction: 'steps(4)',
      animationIterationCount: 'infinite',
    },
  },
});
