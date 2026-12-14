/* =========================================================
   ORGAAA · DAILY (StyleX)
   Traducción de las secciones Daily de css/ de la versión sin React: app.css,
   más las reglas que pegan en responsive.css y voz.css (.vozbtn).
   ========================================================= */
import * as stylex from '@stylexjs/stylex';
import { colors, fonts, glass, sizes } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';

// enter — mensaje nuevo que baja a su lugar (.msg.enter)
const enterKf = stylex.keyframes({
  from: {
    opacity: 0,
    transform: 'translateY(-10px)',
  },
});

export const st = stylex.create({
  /* ---------- Área principal: barra y encabezado (no el padding de .main) ---------- */
  bar: {
    display: 'flex',
    alignItems: 'center',
    // En celular, menos espacio entre piezas para que el encabezado y Reordenar entren en una fila.
    gap: { default: 16, [MQ.phone]: 10 },
    flexWrap: 'wrap',
    minHeight: 44,
  },
  when: {
    fontSize: 13.5,
    color: colors.mu,
    // En celular la fecha va en el encabezado "Hoy · <fecha>" (ver hoyCel).
    display: { default: 'inline-flex', [MQ.phone]: 'none' },
    alignItems: 'center',
    gap: 4,
  },
  // Pestañas Hoy | Semana: en celular se reemplazan por el encabezado "Hoy · <fecha> · Semana ›".
  // display: contents = en escritorio el envoltorio no cambia nada del layout.
  tabsEscritorio: {
    display: { default: 'contents', [MQ.phone]: 'none' },
  },
  // Encabezado de celular: título grande + fecha + link a la otra vista (Semana / Hoy).
  hoyCel: {
    display: { default: 'none', [MQ.phone]: 'flex' },
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: 8,
    // Ocupa el espacio libre y se puede achicar: si no entra, "Semana ›" baja debajo de la fecha
    // y Reordenar sigue arriba a la derecha.
    flex: '1 1 0',
    minWidth: 0,
  },
  hoyCelTitulo: {
    fontSize: 24,
    fontWeight: 600,
    letterSpacing: '-0.02em',
    color: colors.tx,
  },
  hoyCelFecha: {
    fontSize: 15,
    color: colors.mu,
  },
  // "· Trabajo ⋯" en el encabezado del celular cuando hay un workspace elegido.
  hoyCelWs: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 2,
    fontSize: 15,
    color: colors.mu,
    minWidth: 0,
  },
  // "Semana ›": objetivo táctil de 44px de alto sin agrandar la fila.
  hoyCelLink: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 44,
    marginTop: -10,
    marginBottom: -10,
    paddingLeft: 6,
    paddingRight: 6,
    fontSize: 15,
    fontWeight: 600,
    color: colors.tx,
  },
  sp: {
    flex: 1,
    // En celular el encabezado ya ocupa el espacio libre (hoyCel tiene flex: 1).
    display: { default: 'block', [MQ.phone]: 'none' },
  },
  seg: {
    // En celular: barra de ancho completo, en su propia fila debajo del encabezado.
    display: { default: 'flex', [MQ.phone]: 'grid' },
    gridTemplateColumns: { default: 'none', [MQ.phone]: 'repeat(3, minmax(0, 1fr))' },
    width: { default: 'auto', [MQ.phone]: '100%' },
    order: { default: 0, [MQ.phone]: 9 },
    padding: 4,
    borderRadius: 99,
    gap: 2,
  },
  segBtn: {
    display: 'flex',
    alignItems: 'center',
    // En celular: solo texto, centrado, y 44px de alto (objetivo táctil cómodo).
    justifyContent: { default: 'flex-start', [MQ.phone]: 'center' },
    minHeight: { default: 'auto', [MQ.phone]: 44 },
    gap: 7,
    padding: '8px 13px',
    borderRadius: 99,
    fontSize: { default: 13, [MQ.phone]: 14 },
    fontWeight: { default: 500, [MQ.phone]: 600 },
    color: colors.mu,
  },
  segBtnOn: {
    backgroundColor: '#fff',
    color: '#111',
  },
  segIcon: {
    width: 16,
    height: 16,
    // En celular el selector es solo texto.
    display: { default: 'block', [MQ.phone]: 'none' },
  },
  // .bar .seg span — en celular solo quedan los íconos
  // El nombre de la vista se ve siempre (antes en celular quedaba solo el ícono).
  segLabel: {
    display: 'inline',
  },
  // .vozbtn — el texto se esconde en celular (queda el mic)
  vozBtn: {
    fontSize: 13.5,
    gap: 8,
    // En celular no va: Hey Orga ya está en el botón central de la barra de abajo.
    display: { default: 'inline-flex', [MQ.phone]: 'none' },
  },
  // Reordenar más chico en celular (al lado del encabezado).
  reorgBtn: {
    padding: { default: '11px 16px', [MQ.phone]: '8px 14px' },
    fontSize: { default: '13.5px', [MQ.phone]: '13px' },
  },
  vozIcon: {
    width: 16,
    height: 16,
    color: colors.orange,
  },
  head: {
    marginTop: 30,
    marginBottom: 26,
    marginLeft: 0,
    marginRight: 0,
  },

  /* Daily: columna principal + riel */
  daily: {
    display: 'grid',
    gridTemplateColumns: {
      default: `minmax(0, 1fr) ${sizes.rail}`,
      [MQ.wide]: 'minmax(0, 1fr) 300px',
      [MQ.tablet]: 'minmax(0, 1fr)',
    },
    gap: 28,
    alignItems: 'start',
  },
  dailyLibreta: {
    marginTop: 30,
  },
  dailyCol: {
    minWidth: 0,
  },
  heroWrap: {
    marginTop: 14,
  },

  /* Tarjeta "Ahora" */
  hero: {
    position: 'relative',
    padding: { default: '26px 28px', [MQ.phone]: 22 },
    minHeight: { default: 300, [MQ.phone]: 280 },
    display: 'grid',
    gridTemplateColumns: { default: 'minmax(0, 1fr) auto', [MQ.phone]: '1fr' },
    gridTemplateRows: 'auto 1fr auto',
    gap: '0 24px',
  },
  heroEmpty: {
    placeItems: 'center',
    textAlign: 'center',
    display: 'grid',
    gridTemplateColumns: '1fr',
  },
  heroClosing: {
    opacity: 0.3,
    transform: 'scale(0.99)',
    transition: 'all 0.4s',
  },
  hd: {
    gridColumn: '1 / -1',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  hdR: {
    fontSize: 13,
    fontWeight: 600,
  },
  body: {
    gridColumn: 1,
    alignSelf: 'end',
    marginTop: 30,
  },
  h2: {
    fontWeight: 500,
    fontSize: { default: 48, [MQ.phone]: 36 },
    lineHeight: 1,
    letterSpacing: '-0.045em',
  },
  h2Link: {
    cursor: 'pointer',
  },
  tip: {
    fontSize: 16,
    color: colors.mu,
    lineHeight: 1.4,
    marginTop: 12,
    maxWidth: 440,
  },
  emptyTip: {
    marginLeft: 'auto',
    marginRight: 'auto',
    marginTop: 12,
  },
  emptySim: {
    marginTop: 20,
  },
  heroWsico: {
    width: 44,
    height: 44,
    fontSize: 18,
    marginTop: 0,
    marginRight: 'auto',
    marginBottom: 18,
    marginLeft: 'auto',
  },
  ft: {
    gridColumn: '1 / -1',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginTop: 26,
  },
  circBtn: {
    width: 56,
    height: 56,
    borderRadius: '50%',
    borderWidth: 1.5,
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    display: 'grid',
    placeItems: 'center',
    color: { default: '#fff', ':hover': '#111' },
    backgroundColor: { ':hover': '#fff' },
    transition: 'all 0.2s',
    flex: 'none',
  },
  circBtnFill: {
    backgroundColor: { default: '#fff', ':hover': '#fff' },
    color: { default: '#111', ':hover': '#111' },
  },
  circIcon: {
    width: 22,
    height: 22,
  },
  star: {
    fontSize: 34,
    lineHeight: 1,
    width: 52,
    height: 52,
    display: 'grid',
    placeItems: 'center',
    transition: 'transform 0.4s',
    transform: { default: 'none', ':hover': 'rotate(90deg)' },
  },
  tmr: {
    fontWeight: 300,
    fontSize: { default: 96, [MQ.phone]: 64 },
    letterSpacing: '-0.05em',
    lineHeight: 1,
    fontVariantNumeric: 'tabular-nums',
  },
  tmrFocus: {
    gridRow: { default: '2', [MQ.phone]: 'auto' },
    gridColumn: { default: '2', [MQ.phone]: '1' },
    alignSelf: { default: 'end', [MQ.phone]: 'auto' },
    marginTop: { default: 0, [MQ.phone]: 18 },
  },
  prog: {
    gridColumn: '1 / -1',
    height: 3,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    marginTop: 18,
    overflow: 'hidden',
  },
  progI: {
    display: 'block',
    height: '100%',
    backgroundColor: colors.orange,
    transition: 'width 1s linear',
  },
  barW: (pct: number) => ({ width: pct + '%' }),

  /* Filas */
  sect: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 30,
    marginRight: 4,
    marginBottom: 4,
    marginLeft: 4,
    fontSize: 13,
    color: colors.mu,
  },
  sectBtn: {
    fontSize: 13,
    color: { default: colors.mu, ':hover': '#fff' },
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    padding: '15px 18px',
    marginTop: 8,
    borderRadius: sizes.rRow,
    transition: 'opacity 0.35s, transform 0.35s, background 0.2s',
    backgroundImage: {
      default: glass.bg,
      ':hover': 'linear-gradient(155deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05) 60%)',
    },
  },
  // Tarjetas de Hoy en celular (hero y paneles): sin borde ni sombra, con un fondo sutil.
  // En escritorio repiten los valores del vidrio (ui.glass), así no cambia nada.
  tarjetaCelular: {
    borderColor: { default: glass.borderColor, [MQ.phone]: 'transparent' },
    boxShadow: { default: glass.shadow, [MQ.phone]: 'none' },
    backgroundImage: { default: glass.bg, [MQ.phone]: 'none' },
    backgroundColor: { default: 'transparent', [MQ.phone]: 'rgba(255, 255, 255, 0.045)' },
  },
  // Lo mismo para las filas de tareas, que además tienen su degradado al pasar el mouse.
  filaCelular: {
    borderColor: { default: glass.borderColor, [MQ.phone]: 'transparent' },
    boxShadow: { default: glass.shadow, [MQ.phone]: 'none' },
    backgroundImage: {
      default: glass.bg,
      ':hover': 'linear-gradient(155deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05) 60%)',
      [MQ.phone]: 'none',
    },
    backgroundColor: { default: 'transparent', [MQ.phone]: 'rgba(255, 255, 255, 0.045)' },
    // Un poco más de espacio entre filas en celular (separan el espacio y el fondo, no un borde).
    marginTop: { default: 8, [MQ.phone]: 10 },
  },
  // "Cerraste": fila tocable (plegada por defecto) con la cantidad y una flecha.
  cerraste: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    minHeight: 44,
    marginTop: 30,
    paddingLeft: 14,
    paddingRight: 14,
    borderRadius: 14,
    fontSize: 13,
    color: colors.mu,
    backgroundColor: { default: 'rgba(255, 255, 255, 0.035)', ':hover': 'rgba(255, 255, 255, 0.06)' },
    transition: 'background-color 0.2s',
  },
  // La flecha gira cuando la sección está abierta.
  cerrasteFlecha: {
    display: 'inline-block',
    marginLeft: 8,
    transition: 'transform 0.2s',
  },
  cerrasteFlechaAbierta: {
    transform: 'rotate(90deg)',
  },
  rowClosing: {
    opacity: 0.25,
    transform: 'translateX(14px)',
  },
  rowDone: {
    opacity: 0.55,
  },
  t: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    fontWeight: 500,
    letterSpacing: '-0.02em',
    cursor: 'pointer',
  },
  tMoved: {
    color: colors.mu,
  },
  m: {
    fontSize: 13,
    color: colors.mu,
    whiteSpace: 'nowrap',
  },
  back: {
    fontSize: 12,
    color: { default: colors.mu, ':hover': '#fff' },
  },

  /* Elegir workspace (panel de la tarea) */
  wspick: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
  },

  /* Riel derecho */
  rail: {
    display: 'grid',
    gap: 14,
    position: { default: 'sticky', [MQ.tablet]: 'static' },
    // Como ".daily > .rail" de la versión vieja: el riel no arranca pegado a los botones de la barra.
    top: 28,
    marginTop: { default: 32, [MQ.tablet]: 24 },
    gridTemplateColumns: {
      default: 'minmax(0, 1fr)',
      [MQ.tablet]: 'repeat(2, minmax(0, 1fr))',
      [MQ.phone]: '1fr',
    },
    minWidth: 0,
  },
  panel: {
    padding: 18,
    borderRadius: 24,
    minWidth: 0,
  },
  ph: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: 13,
    color: colors.mu,
    marginBottom: 6,
  },
  msg: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    padding: '10px 4px',
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.line,
  },
  msgLast: {
    borderBottomWidth: 0,
  },
  msgEnter: {
    animationName: enterKf,
    animationDuration: '0.6s',
    animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1.2)',
  },
  msgB: {
    flex: 1,
    minWidth: 0,
  },
  n: {
    fontSize: 12,
    color: colors.mu,
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
  },
  g: {
    fontSize: 14,
    fontWeight: 500,
    marginTop: 2,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  gReading: {
    color: colors.mu,
  },
  tag: {
    fontSize: 11,
    fontWeight: 600,
    color: colors.orange,
    whiteSpace: 'nowrap',
  },
  ev: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    padding: '9px 4px',
    fontSize: 14,
  },
  evH: {
    width: 44,
    color: colors.mu,
    fontSize: 12.5,
    fontVariantNumeric: 'tabular-nums',
  },
  evT: {
    flex: 1,
  },
  mini: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  miniRing: {
    width: 52,
    height: 52,
    flex: 'none',
  },
  miniB: {
    fontSize: 22,
    fontWeight: 500,
    letterSpacing: '-0.03em',
  },
  simFull: {
    width: '100%',
    marginTop: 10,
  },

  /* Semana */
  weekgrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(7, minmax(0, 1fr))',
      [MQ.tablet]: 'repeat(7, minmax(120px, 1fr))',
    },
    gap: 8,
    overflowX: { default: 'visible', [MQ.tablet]: 'auto' },
  },
  wcol: {
    borderRadius: 22,
    padding: '12px 10px',
    minHeight: 340,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  wcolOn: {
    backgroundImage: 'linear-gradient(155deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.06) 60%)',
  },
  wh: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: 2,
    paddingRight: 4,
    paddingBottom: 8,
    paddingLeft: 4,
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.line,
    marginBottom: 4,
  },
  whSpan: {
    fontSize: 12,
    color: colors.mu,
    textTransform: 'capitalize',
  },
  whB: {
    fontSize: 22,
    fontWeight: 500,
    letterSpacing: '-0.03em',
  },
  whBToday: {
    fontSize: 22,
    fontWeight: 500,
    letterSpacing: '-0.03em',
    color: colors.orange,
  },
  wi: {
    fontSize: 12.5,
    padding: '8px 9px',
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    lineHeight: 1.25,
    borderLeftWidth: 3,
    borderLeftStyle: 'solid',
    borderLeftColor: 'var(--c, #888)',
  },
  wiSmall: {
    // flex: para alinear el logo mini de la app con la hora.
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    color: colors.mu,
    fontSize: 11,
    marginBottom: 2,
  },
  wiTask: {
    backgroundColor: 'rgba(239, 122, 53, 0.1)',
    cursor: 'pointer',
  },
  statgrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 10,
    marginTop: 16,
  },
  stat: {
    padding: 18,
    borderRadius: 22,
  },
  statB: {
    display: 'block',
    fontSize: 34,
    fontWeight: 500,
    letterSpacing: '-0.04em',
  },
  statSpan: {
    fontSize: 12.5,
    color: colors.mu,
  },

  /* Kanban */
  kan: {
    display: 'grid',
    gridTemplateColumns: {
      default: 'repeat(4, minmax(220px, 1fr))',
      [MQ.phone]: 'repeat(4, 240px)',
    },
    gap: 12,
    overflowX: 'auto',
    paddingBottom: 8,
  },
  kcol: {
    borderRadius: 24,
    padding: 12,
    minHeight: 420,
    backgroundColor: 'rgba(255, 255, 255, 0.025)',
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: colors.line,
    transition: 'background 0.2s, border-color 0.2s',
  },
  kcolOver: {
    backgroundColor: 'rgba(239, 122, 53, 0.08)',
    borderColor: 'rgba(239, 122, 53, 0.6)',
  },
  kh: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: 13,
    color: colors.mu,
    paddingTop: 4,
    paddingRight: 6,
    paddingBottom: 10,
    paddingLeft: 6,
  },
  kc: {
    padding: 14,
    borderRadius: 18,
    marginBottom: 8,
    cursor: { default: 'grab', ':active': 'grabbing' },
  },
  kcDragging: {
    opacity: 0.4,
  },
  kcFocus: {
    borderColor: colors.orange,
  },
  kcDone: {
    opacity: 0.55,
  },
  kt: {
    fontSize: 15,
    fontWeight: 500,
    letterSpacing: '-0.02em',
    marginBottom: 12,
    cursor: 'pointer',
  },
  km: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: 12,
    color: colors.mu,
  },
  kmDot: (c: string) => ({
    display: 'inline-block',
    width: 8,
    height: 8,
    borderRadius: '50%',
    marginRight: 6,
    backgroundColor: c,
  }),
  kempty: {
    fontSize: 12.5,
    color: colors.fa,
    textAlign: 'center',
    paddingTop: 30,
    paddingBottom: 30,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    borderRadius: 16,
  },

  /* Libreta */
  paper: {
    position: 'relative',
    maxWidth: 720,
    backgroundColor: colors.paper,
    color: colors.paperInk,
    borderRadius: '10px 26px 26px 10px',
    padding: { default: '40px 40px 40px 90px', [MQ.phone]: '30px 22px 80px 70px' },
    fontFamily: fonts.hand,
    fontSize: { default: 28, [MQ.phone]: 24 },
    lineHeight: '44px',
    boxShadow: '0 30px 60px -20px rgba(0, 0, 0, 0.7)',
    backgroundImage:
      'linear-gradient(90deg, transparent 64px, rgba(192, 57, 43, 0.45) 64px, rgba(192, 57, 43, 0.45) 66px, transparent 66px), repeating-linear-gradient(transparent 0 43px, rgba(29, 42, 74, 0.13) 43px 44px)',
    backgroundPosition: '0 0, 0 22px',
    '::before': {
      content: '""',
      position: 'absolute',
      left: 22,
      top: 30,
      bottom: 30,
      width: 16,
      backgroundImage: 'radial-gradient(circle, #050505 7px, transparent 8px)',
      backgroundPosition: '0 0',
      backgroundSize: '16px 88px',
      backgroundRepeat: 'repeat-y',
    },
  },
  paperPh: {
    fontSize: 40,
    fontWeight: 700,
    marginBottom: 8,
  },
  paperPhSmall: {
    fontSize: 24,
    fontWeight: 500,
    opacity: 0.6,
    marginLeft: 8,
  },
  ln: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    minHeight: 44,
  },
  lnDone: {
    opacity: 0.6,
  },
  box: {
    width: 22,
    height: 22,
    flex: 'none',
    position: 'relative',
  },
  lnTitle: {
    cursor: 'pointer',
  },
  hl: {
    backgroundImage: 'linear-gradient(transparent 55%, rgba(255, 228, 92, 0.85) 55% 90%, transparent 90%)',
  },
  lnSmall: {
    marginLeft: 'auto',
    fontSize: 22,
    opacity: 0.55,
  },
  pnote: {
    marginTop: 10,
    fontSize: 26,
    color: colors.paperRed,
  },
  pdoodle: {
    position: 'absolute',
    right: 36,
    bottom: 20,
    fontSize: 30,
    color: colors.orange,
    transform: 'rotate(-6deg)',
  },

  /* Detalle de tarea (panel lateral) */
  top: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // Día de la tarea ("Hoy · dom 13", "Mañana", "Vie 18"): se lee de un vistazo, arriba del título.
  diaTag: {
    alignSelf: 'flex-start',
    display: 'inline-flex',
    alignItems: 'center',
    marginTop: { default: 22, [MQ.phone]: 16 },
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 12,
    paddingRight: 12,
    borderRadius: 99,
    fontSize: 13,
    fontWeight: 600,
    color: colors.tx,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  // "Hoy" con el naranja de la marca.
  diaTagHoy: {
    backgroundColor: 'rgba(239, 122, 53, 0.2)',
  },
  h3: {
    // En celular más chico: el título largo no empuja las acciones fuera de la hoja.
    fontSize: { default: 36, [MQ.phone]: 28 },
    fontWeight: 500,
    letterSpacing: '-0.045em',
    lineHeight: { default: 1.02, [MQ.phone]: 1.08 },
    marginTop: 12,
  },
  dtTip: {
    fontSize: { default: 16, [MQ.phone]: 15 },
    color: colors.mu,
    marginTop: 12,
    lineHeight: 1.45,
  },
  focusBtn: {
    marginTop: 22,
  },
  acts3: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 8,
    marginTop: 10,
  },
  actBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    padding: '14px 8px',
    minHeight: 44,
    borderRadius: 18,
    backgroundColor: { default: 'rgba(255, 255, 255, 0.06)', ':hover': 'rgba(255, 255, 255, 0.12)' },
    fontSize: { default: 13, [MQ.phone]: 14 },
  },
  actBusy: {
    opacity: 0.5,
  },
  actIcon: {
    width: 20,
    height: 20,
  },
  actStar: {
    fontSize: 20,
    lineHeight: 1,
  },
  meta: {
    display: 'grid',
    gap: 8,
    marginTop: 22,
  },
  metaRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: { default: 13.5, [MQ.phone]: 14 },
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.line,
  },
  metaLabel: {
    color: colors.mu,
  },
  quote: {
    marginTop: 18,
    padding: '14px 16px',
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    fontSize: 14,
    lineHeight: 1.45,
  },
  quoteSmall: {
    display: 'block',
    color: colors.mu,
    fontSize: 12,
    marginBottom: 4,
  },
  qlab: {
    fontSize: 13,
    color: colors.mu,
    marginTop: 20,
    marginBottom: 10,
    marginLeft: 0,
    marginRight: 0,
    display: 'flex',
    gap: 8,
    alignItems: 'center',
  },
  learn: {
    marginTop: 10,
    fontSize: 12.5,
    color: colors.orange,
  },
  wstDim: {
    opacity: 0.45,
  },
  // Chips de workspace del panel: en celular más altos y legibles (tocables con el dedo).
  wsChip: {
    minHeight: { default: 28, [MQ.phone]: 36 },
    paddingLeft: { default: 10, [MQ.phone]: 14 },
    paddingRight: { default: 10, [MQ.phone]: 14 },
    fontSize: { default: '11.5px', [MQ.phone]: '13px' },
  },
});
