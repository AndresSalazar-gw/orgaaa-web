/* Estilos de Cuenta: perfil Spotify, panes, Recap, OAuth, nuevo workspace.
   Traducción de css/ de la versión sin React: app.css (secciones Cuenta → Recap / nwwrap) +
   responsive.css y qtop/qbar/circ de entry.css. */
import * as stylex from '@stylexjs/stylex';
import { colors, fonts, sizes } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';

export const st = stylex.create({
  /* Barra de la pantalla (V.cuenta .bar) */
  bar: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap',
    minHeight: '44px',
  },
  when: {
    fontSize: '13.5px',
    color: colors.mu,
  },
  sp: {
    flex: 1,
  },

  /* Grid Spotify */
  acctgrid: {
    display: 'grid',
    gridTemplateColumns: {
      default: '340px minmax(0, 1fr)',
      [MQ.wide]: '300px minmax(0, 1fr)',
      [MQ.phone]: '1fr',
    },
    gap: '28px',
    alignItems: 'start',
    marginTop: '26px',
  },
  // .acctgrid.sub .acctside — en celular se esconde el menú cuando ves un pane
  acctSideSub: {
    display: { default: 'block', [MQ.phone]: 'none' },
  },
  // .acctgrid:not(.sub) .pane — en celular el pane se esconde en cuenta-menu
  paneMenu: {
    display: { default: 'block', [MQ.phone]: 'none' },
  },

  /* Acordeón de perfil */
  acct: {
    padding: '8px',
    borderRadius: '26px',
  },
  accH: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    width: '100%',
    padding: '12px',
    borderRadius: '20px',
    textAlign: 'left',
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.04)' },
  },
  accAv: {
    width: '48px',
    height: '48px',
    fontSize: '20px',
  },
  pn: {
    fontSize: '17px',
    fontWeight: 600,
  },
  chev: {
    transition: 'transform 0.3s',
    color: colors.mu,
  },
  chevOpen: {
    transform: 'rotate(180deg)',
  },
  accBody: {
    display: 'grid',
    gridTemplateRows: '0fr',
    transition: 'grid-template-rows 0.35s',
  },
  accBodyOpen: {
    gridTemplateRows: '1fr',
  },
  accBodyInner: {
    overflow: 'hidden',
  },
  accSep: {
    height: '1px',
    backgroundColor: colors.line,
    margin: '6px 12px',
  },
  wsrow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    padding: '10px 12px',
    borderRadius: '16px',
    fontSize: '14.5px',
    textAlign: 'left',
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.05)' },
  },
  wsrowOn: {
    backgroundColor: {
      default: 'rgba(255, 255, 255, 0.08)',
      ':hover': 'rgba(255, 255, 255, 0.08)',
    },
  },
  wsicoAdd: {
    width: '30px',
    height: '30px',
    borderRadius: '9px',
    display: 'grid',
    placeItems: 'center',
    fontSize: '13px',
    fontWeight: 700,
    flex: 'none',
    borderWidth: '1px',
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'transparent',
    backgroundImage: 'none',
  },
  userIco: {
    width: '16px',
    height: '16px',
  },
  menu: {
    display: 'grid',
    gap: '2px',
    marginTop: '12px',
  },
  mi: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '13px 14px',
    borderRadius: '18px',
    width: '100%',
    textAlign: 'left',
    fontSize: '15px',
    fontWeight: 500,
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.05)' },
  },
  miOn: {
    backgroundColor: {
      default: 'rgba(255, 255, 255, 0.09)',
      ':hover': 'rgba(255, 255, 255, 0.09)',
    },
  },
  mico: {
    width: '22px',
    height: '22px',
    color: colors.mu,
    flex: 'none',
  },
  micoSvg: {
    width: '22px',
    height: '22px',
  },
  ml: {
    flex: 1,
  },
  m: {
    fontSize: '12.5px',
    color: colors.mu,
  },
  pane: {
    minWidth: 0,
  },
  paneH1: {
    fontWeight: 500,
    // 40px también en celular: en la versión vieja ".pane h1" le gana al "h1 {36px}" del celular.
    fontSize: '40px',
    lineHeight: 1,
    letterSpacing: '-0.045em',
    marginBottom: '24px',
  },
  paneH1Span: {
    color: colors.mu,
  },
  // .pane .back — solo celular
  back: {
    display: { default: 'none', [MQ.phone]: 'inline-grid' },
    marginBottom: { default: 0, [MQ.phone]: '10px' },
  },
  reset: {
    display: 'block',
    marginTop: '26px',
    marginRight: 'auto',
    marginLeft: 'auto',
    fontSize: '12.5px',
    color: colors.fa,
    textDecoration: 'underline',
  },
  resetSpaced: {
    marginTop: '8px',
  },

  /* Filas / secciones (también en daily; acá las usamos en perfil y resumen) */
  sect: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '30px',
    marginRight: '4px',
    marginBottom: '4px',
    marginLeft: '4px',
    fontSize: '13px',
    color: colors.mu,
  },
  sectBtn: {
    fontSize: '13px',
    color: { default: colors.mu, ':hover': '#fff' },
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '15px 18px',
    marginTop: '8px',
    borderRadius: sizes.rRow,
    transition: 'opacity 0.35s, transform 0.35s, background 0.2s',
    backgroundImage: {
      default: 'none',
      ':hover': 'linear-gradient(155deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05) 60%)',
    },
  },
  rowT: {
    flex: 1,
    minWidth: 0,
    fontSize: '16px',
    fontWeight: 500,
    letterSpacing: '-0.02em',
  },
  rowM: {
    fontSize: '13px',
    color: colors.mu,
    whiteSpace: 'nowrap',
  },
  chiprowMt: {
    marginTop: '12px',
  },
  flex1: {
    flex: 1,
  },

  /* Perfil */
  pfgrid: {
    display: 'grid',
    gridTemplateColumns: { default: 'repeat(2, minmax(0, 1fr))', [MQ.phone]: '1fr' },
    gap: '10px',
  },
  pfcard: {
    padding: '18px',
    borderRadius: '22px',
  },
  pfK: {
    fontSize: '12px',
    color: colors.mu,
    marginBottom: '8px',
  },
  pfV: {
    fontSize: '17px',
    fontWeight: 500,
  },

  /* Resumen */
  statgrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '10px',
    marginTop: '16px',
  },
  statgrid0: {
    marginTop: 0,
  },
  stat: {
    padding: '18px',
    borderRadius: '22px',
  },
  statB: {
    display: 'block',
    fontSize: '34px',
    fontWeight: 500,
    letterSpacing: '-0.04em',
  },
  statSpan: {
    fontSize: '12.5px',
    color: colors.mu,
  },
  twocol: {
    display: 'grid',
    gridTemplateColumns: { default: 'minmax(0, 1fr) minmax(0, 1fr)', [MQ.tablet]: '1fr' },
    gap: '22px',
    alignItems: 'start',
  },
  twocolMt: {
    marginTop: '8px',
  },
  pv: {
    borderRadius: '22px',
    padding: '16px',
    maxWidth: '460px',
  },
  pvWa: {
    backgroundColor: '#0b141a',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  pvh: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    fontWeight: 600,
    marginBottom: '10px',
  },
  bub: {
    backgroundColor: '#005c4b',
    // En la versión vieja el .bub del chat (voz.css) pisaba a este: radio 20px,
    // padding 12/16, letra 15.5px y ancho máximo 82%. Lo copiamos para que se vea igual.
    borderRadius: '20px',
    padding: '12px 16px',
    // En celular, como el .bub del chat: 15px y hasta 88% de ancho.
    fontSize: { default: '15.5px', [MQ.phone]: '15px' },
    lineHeight: 1.5,
    maxWidth: { default: 'min(560px, 82%)', [MQ.phone]: '88%' },
    whiteSpace: 'pre-wrap',
  },
  pvMail: {
    backgroundColor: '#fff',
    color: '#111',
  },
  pvMailLabel: {
    color: '#666',
  },
  mailbody: {
    fontSize: '14px',
    lineHeight: 1.55,
    marginTop: '10px',
    whiteSpace: 'pre-wrap',
  },
  pvNoti: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    fontSize: '14px',
    lineHeight: 1.4,
  },
  pvWidp: {
    backgroundColor: colors.orange,
    color: '#111',
    width: '220px',
    aspectRatio: '1',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  wbig: {
    fontSize: '52px',
    fontWeight: 500,
    letterSpacing: '-0.04em',
  },
  previewMt: {
    marginTop: '12px',
  },
  logo22: { fontSize: '22px' },
  logo20: { fontSize: '20px' },
  logo24: { fontSize: '24px' },
  logo12: { fontSize: '12px' },
  labelInk: { color: '#111' },

  /* Progreso */
  wsbar: {
    display: 'grid',
    gridTemplateColumns: '1fr auto',
    gap: '6px',
    marginTop: '14px',
    fontSize: '14px',
  },
  wbar: {
    gridColumn: '1 / -1',
    height: '6px',
    borderRadius: '6px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  wbarI: {
    display: 'block',
    height: '100%',
    borderRadius: '6px',
  },
  wbarW: (pct: number) => ({ width: `${pct}%` }),
  wbarBg: (c: string) => ({ backgroundColor: c }),
  pcols: {
    display: 'grid',
    gridTemplateColumns: { default: 'repeat(3, 1fr)', [MQ.tablet]: '1fr' },
    gap: '10px',
    marginTop: '20px',
  },
  pcol: {
    padding: '18px',
    borderRadius: '22px',
  },
  ph2: {
    fontSize: '13px',
    color: colors.mu,
    marginBottom: '10px',
  },
  pli: {
    fontSize: '15px',
    paddingTop: '5px',
    paddingBottom: '5px',
  },
  pliNo: {
    color: colors.mu,
  },
  noBlame: {
    marginTop: '8px',
  },

  /* Conexiones */
  cgrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
    gap: '10px',
  },
  ctile: {
    padding: '18px',
    borderRadius: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    minHeight: '190px',
    textAlign: 'left',
  },
  ctileOff: {
    opacity: 0.75,
  },
  ctileH: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ctileNm: {
    fontSize: '16px',
    fontWeight: 600,
  },
  ctileSt: {
    fontSize: '12.5px',
    color: colors.mu,
    marginTop: '4px',
    lineHeight: 1.4,
  },
  ctileFt: {
    marginTop: 'auto',
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  connectBtn: {
    padding: '10px 16px',
    fontSize: '13.5px',
  },
  pillOn: {
    fontSize: '11.5px',
    fontWeight: 600,
    color: '#6ee7a0',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    '::before': {
      content: '""',
      width: '6px',
      height: '6px',
      borderRadius: '50%',
      backgroundColor: '#6ee7a0',
    },
  },
  how: {
    marginTop: '26px',
    display: 'grid',
    gridTemplateColumns: { default: 'repeat(4, 1fr)', [MQ.wide]: 'repeat(2, 1fr)', [MQ.phone]: '1fr' },
    gap: '10px',
  },
  howDiv: {
    padding: '16px',
    borderRadius: '20px',
    fontSize: '13px',
    color: colors.mu,
    lineHeight: 1.4,
  },
  howB: {
    display: 'block',
    fontFamily: fonts.cond,
    // Tamaño óptico 72 = el corte "Display" angosto de la versión vieja.
    fontVariationSettings: fonts.condVariation,
    fontWeight: 900,
    fontSize: '26px',
    color: colors.orange,
    lineHeight: 1,
    marginBottom: '6px',
  },

  /* OAuth / WhatsApp */
  oauthApps: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    marginTop: '6px',
    marginBottom: '18px',
  },
  /* ---------- Vincular WhatsApp (modo real, con sesión) ---------- */
  // Un paso de la vinculación: número, texto y botón.
  waPaso: {
    display: 'grid',
    gap: '10px',
    padding: '16px 18px',
    borderRadius: '20px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginTop: '14px',
    textAlign: 'left',
  },
  waPasoN: {
    fontSize: '12px',
    fontWeight: 600,
    color: colors.mu,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  // El código ORGA-XXXX, grande y fácil de leer.
  waCodigo: {
    fontFamily: fonts.cond,
    fontVariationSettings: fonts.condVariation,
    fontWeight: 800,
    fontSize: '44px',
    lineHeight: 1,
    letterSpacing: '0.04em',
    color: colors.orange,
    userSelect: 'all',
  },
  // Botón-link (wa.me) con el aspecto del botón blanco de la app.
  // En una sola línea y centrado (en 390 se partía en dos y quedaba a la izquierda).
  waEnlace: {
    textDecoration: 'none',
    width: '100%',
    textAlign: 'center',
    whiteSpace: 'nowrap',
    paddingLeft: { default: '22px', [MQ.phone]: '12px' },
    paddingRight: { default: '22px', [MQ.phone]: '12px' },
  },
  // Nota chica debajo del código: el "join" del sandbox de Twilio (secundario).
  waNota: {
    marginTop: '12px',
    fontSize: '12.5px',
    lineHeight: 1.45,
    color: colors.mu,
    textAlign: 'center',
  },
  waNotaLink: {
    color: colors.tx,
    fontWeight: 600,
    textDecoration: 'underline',
    textUnderlineOffset: '2px',
  },
  // "Esperando tu mensaje…" / "Vence en …".
  waEstado: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    marginTop: '16px',
    marginBottom: '16px',
    fontSize: '13px',
    color: colors.mu,
  },
  waOk: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#6ee7a0',
    textAlign: 'center',
    marginTop: '18px',
    marginBottom: '18px',
  },
  waError: {
    fontSize: '13px',
    color: colors.orange,
    textAlign: 'center',
    marginTop: '12px',
  },
  mlAuto: {
    marginLeft: 'auto',
  },
  dash: {
    width: '40px',
    borderTopWidth: '2px',
    borderTopStyle: 'dashed',
    borderTopColor: 'rgba(255, 255, 255, 0.3)',
  },
  oauthH3: {
    fontSize: '24px',
    fontWeight: 500,
    letterSpacing: '-0.03em',
    textAlign: 'center',
  },
  who: {
    textAlign: 'center',
    fontSize: '13px',
    color: colors.mu,
    marginTop: '6px',
  },
  scopes: {
    marginTop: '20px',
    marginBottom: '20px',
    display: 'grid',
    gap: '8px',
  },
  scopesTight: {
    marginTop: 0,
  },
  scope: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    padding: '12px 14px',
    borderRadius: '16px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    fontSize: '14px',
    textAlign: 'left',
    width: '100%',
  },
  ck: {
    width: '20px',
    height: '20px',
    borderRadius: '6px',
    borderWidth: '1.5px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.4)',
    flex: 'none',
    display: 'grid',
    placeItems: 'center',
    fontSize: '12px',
    marginTop: '1px',
  },
  ckOn: {
    backgroundColor: colors.orange,
    borderColor: colors.orange,
    color: '#111',
  },
  scopeSmall: {
    display: 'block',
    color: colors.mu,
    fontSize: '12px',
    marginTop: '2px',
  },
  acts: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px',
  },
  waqr: {
    display: 'flex',
    gap: '18px',
    alignItems: 'center',
    padding: '18px',
    borderRadius: '20px',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginTop: '16px',
    marginBottom: '16px',
  },
  qr: {
    width: '96px',
    height: '96px',
    borderRadius: '12px',
    backgroundColor: '#fff',
    flex: 'none',
    padding: '8px',
  },
  waqrB: {
    fontSize: '20px',
    fontWeight: 600,
    letterSpacing: '-0.02em',
  },
  qlabPick: {
    marginTop: 0,
    marginBottom: '10px',
  },

  /* Widgets */
  wgrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '14px',
  },
  wbox: {
    padding: '18px',
    borderRadius: '26px',
  },
  wl: {
    fontSize: '12.5px',
    color: colors.mu,
    marginBottom: '12px',
  },
  lock: {
    textAlign: 'center',
    paddingTop: '12px',
    paddingBottom: '12px',
  },
  clock: {
    fontSize: '64px',
    fontWeight: 600,
    letterSpacing: '-0.04em',
    lineHeight: 1,
  },
  wrow: {
    display: 'flex',
    gap: '10px',
    justifyContent: 'center',
    marginTop: '14px',
  },
  gauge: {
    width: '66px',
    height: '66px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    fontSize: '12px',
    fontWeight: 600,
    position: 'relative',
  },
  gaugeSvg: {
    position: 'absolute',
    inset: 0,
  },
  lrect: {
    padding: '10px 14px',
    borderRadius: '18px',
    fontSize: '12px',
    color: colors.mu,
    textAlign: 'left',
    minWidth: '130px',
  },
  lrectB: {
    display: 'block',
    color: '#fff',
    fontSize: '14px',
  },
  homegrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
  },
  wsmall: {
    aspectRatio: '1',
    borderRadius: '22px',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  wsmallT: {
    fontSize: '16px',
    fontWeight: 600,
    lineHeight: 1.1,
  },
  wsmallOr: {
    backgroundColor: colors.orange,
    color: '#111',
  },
  wsmallFoot: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  arrow20: {
    width: '20px',
    height: '20px',
  },
  wsmallCount: {
    fontSize: '34px',
    fontWeight: 500,
    letterSpacing: '-0.04em',
  },
  pillc: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    backgroundColor: '#000',
    borderRadius: '99px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 0,
    paddingRight: '14px',
    paddingBottom: 0,
    paddingLeft: '8px',
    fontSize: '13px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  pillcL: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  exp: {
    marginTop: '10px',
    backgroundColor: '#000',
    borderRadius: '30px',
    padding: '16px 20px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  expTm: {
    fontSize: '40px',
    fontWeight: 300,
    letterSpacing: '-0.04em',
  },
  focusBtn: {
    width: '100%',
    marginTop: '10px',
  },
  macmock: {
    borderRadius: '16px',
    overflow: 'hidden',
    backgroundImage: 'linear-gradient(135deg, #3a2213, #120b07)',
  },
  mb: {
    height: '26px',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: '10px',
    paddingRight: '10px',
    fontSize: '11px',
    position: 'relative',
  },
  isl: {
    position: 'absolute',
    left: '50%',
    transform: 'translateX(-50%)',
    top: 0,
    height: '26px',
    backgroundColor: '#000',
    borderRadius: '0 0 12px 12px',
    paddingLeft: '14px',
    paddingRight: '14px',
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  desk: {
    height: '140px',
    padding: '14px',
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  dw: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    backdropFilter: 'blur(10px)',
    borderRadius: '16px',
    padding: '12px 14px',
    minWidth: '140px',
  },
  dwTitle: {
    fontWeight: 600,
  },

  /* Plan */
  plans: {
    display: 'grid',
    gridTemplateColumns: { default: 'repeat(2, minmax(0, 1fr))', [MQ.phone]: '1fr' },
    gap: '12px',
  },
  plan: {
    padding: '24px',
    borderRadius: '26px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  planPro: {
    backgroundColor: colors.orange,
    color: '#111',
    borderWidth: 0,
  },
  badgeStart: {
    alignSelf: 'flex-start',
  },
  badgePro: {
    alignSelf: 'flex-start',
    backgroundColor: '#111',
    color: '#fff',
  },
  pr: {
    fontSize: '44px',
    fontWeight: 500,
    letterSpacing: '-0.045em',
  },
  prSmall: {
    fontSize: '15px',
    fontWeight: 500,
    opacity: 0.6,
  },
  planUl: {
    listStyleType: 'none',
    display: 'grid',
    gap: '8px',
    fontSize: '14px',
  },
  planLi: {
    '::before': {
      content: '"✳ "',
      color: colors.orange,
    },
  },
  planLiPro: {
    '::before': {
      content: '"✳ "',
      color: '#111',
    },
  },
  fineLeft: {
    textAlign: 'left',
  },

  /* Recap */
  recapwrap: {
    position: 'fixed',
    inset: 0,
    zIndex: 55,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    display: 'grid',
    placeItems: 'center',
    backdropFilter: 'blur(8px)',
  },
  recap: {
    position: 'relative',
    width: 'min(400px, 92vw)',
    aspectRatio: '9/16',
    maxHeight: '92vh',
    borderRadius: '28px',
    overflow: 'hidden',
    padding: '22px',
    display: 'flex',
    flexDirection: 'column',
    cursor: 'pointer',
    userSelect: 'none',
  },
  recapColors: (bg: string, fg: string) => ({
    backgroundColor: bg,
    color: fg,
  }),
  rbars: {
    display: 'flex',
    gap: '4px',
  },
  rbar: {
    flex: 1,
    height: '3px',
    borderRadius: '3px',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  rbarOn: {
    backgroundColor: 'currentColor',
  },
  rtop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '14px',
  },
  rx: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    fontSize: '16px',
  },
  rk: {
    marginTop: 'auto',
    fontSize: '16px',
    fontWeight: 600,
    position: 'relative',
    zIndex: 1,
  },
  rbig: {
    fontFamily: fonts.cond,
    // Tamaño óptico 72 = el corte "Display" angosto de la versión vieja.
    fontVariationSettings: fonts.condVariation,
    fontWeight: 900,
    fontSize: '76px',
    lineHeight: 0.86,
    textTransform: 'uppercase',
    marginTop: '10px',
    position: 'relative',
    zIndex: 1,
  },
  rsub: {
    fontSize: '15px',
    marginTop: '16px',
    opacity: 0.75,
    position: 'relative',
    zIndex: 1,
  },
  rshare: {
    marginTop: '22px',
    alignSelf: 'flex-start',
    padding: '12px 18px',
    borderRadius: '99px',
    backgroundColor: 'currentColor',
    fontWeight: 600,
    fontSize: '14px',
    position: 'relative',
    zIndex: 1,
  },
  rshareSpan: {
    filter: 'invert(1)',
  },
  rshareFg: (fg: string) => ({ color: fg }),
  rnav: {
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    color: '#fff',
    fontSize: '20px',
    zIndex: 2,
  },
  rnavL: {
    left: 'calc(50% - 250px)',
  },
  rnavR: {
    right: 'calc(50% - 250px)',
  },
  sgrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '10px',
    marginTop: '16px',
  },
  sopt: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    padding: '10px',
    borderRadius: '16px',
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.06)' },
  },
  soptIco: {
    width: '52px',
    height: '52px',
    borderRadius: '16px',
    display: 'grid',
    placeItems: 'center',
    fontWeight: 700,
    fontSize: '13px',
  },
  soptBg: (c: string) => ({ backgroundColor: c }),
  shareH3: {
    fontSize: '24px',
    fontWeight: 500,
    letterSpacing: '-0.03em',
  },

  /* Nuevo workspace (qtop/qbar/circ de entry.css + nwwrap de app.css) */
  nwwrap: {
    maxWidth: '760px',
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  qtop: {
    width: '100%',
    maxWidth: 'none',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qbar: {
    width: '100%',
    maxWidth: 'none',
    height: '3px',
    borderRadius: '3px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginTop: '18px',
    overflow: 'hidden',
  },
  qbarI: {
    display: 'block',
    height: '100%',
    backgroundColor: colors.orange,
    transition: 'width 0.4s',
  },
  qbarW: (pct: number) => ({ width: `${pct}%` }),
  qlab: {
    fontSize: '13px',
    color: colors.mu,
    marginTop: { default: '32px', [MQ.phone]: '24px' },
    marginRight: '2px',
    marginBottom: '12px',
    marginLeft: '2px',
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  qfoot: {
    width: '100%',
    maxWidth: 'none',
    display: 'flex',
    justifyContent: 'flex-start',
    gap: '10px',
    marginTop: '40px',
  },
  qContinue: {
    minWidth: '220px',
  },
  nwBody: {
    marginTop: '6vh',
  },
  nwName: {
    maxWidth: '460px',
  },
  nwHint: {
    fontSize: '14px',
  },
  nwGap: {
    height: '20px',
  },
  skip: {
    fontSize: '14px',
    color: { default: colors.mu, ':hover': '#fff' },
  },
  circles: {
    display: 'flex',
    gap: '14px',
    flexWrap: 'wrap',
  },
  circ: {
    width: { default: '138px', [MQ.phone]: '104px' },
    height: { default: '138px', [MQ.phone]: '104px' },
    borderRadius: '50%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    fontSize: { default: '15px', [MQ.phone]: '14px' },
    fontWeight: 500,
    transition: 'all 0.2s',
    transform: { ':hover': 'translateY(-2px)' },
  },
  circOn: {
    backgroundColor: '#fff',
    color: '#111',
  },
  addrow: {
    display: 'flex',
    gap: '8px',
    marginTop: '12px',
    maxWidth: '420px',
  },
  rules: {
    paddingTop: { default: '22px', [MQ.phone]: '18px' },
    paddingRight: { default: '22px', [MQ.phone]: '18px' },
    paddingBottom: { default: '22px', [MQ.phone]: '18px' },
    paddingLeft: { default: '22px', [MQ.phone]: '18px' },
    borderRadius: '24px',
    display: 'grid',
    gap: '14px',
    maxWidth: '560px',
  },
  rh: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  rhB: {
    fontSize: '18px',
    fontWeight: 600,
  },
  rule: {
    fontSize: '14px',
    display: 'grid',
    gridTemplateColumns: '120px 1fr',
    gap: '10px',
  },
  ruleSpan: {
    color: colors.mu,
  },
  nwReady: {
    marginTop: '20px',
    fontSize: '13.5px',
    lineHeight: 1.5,
  },
  nwH1: {
    // En la versión vieja este h1 no está dentro de .qbody, así que no lleva el margen de 28px.
    marginBottom: 0,
  },
  dotBg: (c: string) => ({ backgroundColor: c }),
});
