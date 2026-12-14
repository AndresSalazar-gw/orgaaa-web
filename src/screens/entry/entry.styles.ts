/* =========================================================
   ORGAAA · ESTILOS DE ENTRADA
   Traducción de css/ de la versión sin React: entry.css (salvo el wrapper .entry)
   + reglas de bienvenida en base.css (860px) y split/circ en responsive.css (860px).
   ========================================================= */
import * as stylex from '@stylexjs/stylex';
import { colors, fonts } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';

// Latido del punto naranja mientras volvemos de Google.
const pulse = stylex.keyframes({
  '0%, 100%': { opacity: 0.25, transform: 'scale(0.8)' },
  '50%': { opacity: 1, transform: 'scale(1.15)' },
});

export const st = stylex.create({
  /* ——— Bienvenida ——— */
  welcome: {
    position: 'relative',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '90px 24px 70px',
    overflow: 'hidden',
    backgroundColor: '#050505',
    color: colors.tx,
  },
  // .welcome.opt-b
  welcomeB: {
    backgroundColor: colors.orange,
    color: '#111',
  },
  top: {
    position: 'absolute',
    top: '22px',
    left: '28px',
    right: '28px',
    display: 'flex',
    // space-between también en celular: en la versión vieja el "center" de base.css
    // quedaba pisado por entry.css, así que el selector de temas va a la izquierda.
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '14px',
    fontWeight: 600,
  },
  optsw: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 4px 4px 14px',
    borderRadius: '99px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  optswB: {
    borderColor: 'rgba(0, 0, 0, 0.2)',
  },
  // .optsw .label (no usamos ui.label: acá hereda color y va más opaco)
  optswLabel: {
    // Tamaño de .label (12px / 1.35), que en la versión vieja también tenía esta etiqueta.
    fontSize: '12px',
    lineHeight: 1.35,
    marginRight: '6px',
    color: 'inherit',
    opacity: 0.55,
  },
  optBtn: {
    padding: '7px 13px',
    borderRadius: '99px',
    fontSize: '12.5px',
    fontWeight: 600,
    opacity: 0.6,
  },
  optBtnOn: {
    opacity: 1,
    backgroundColor: colors.tx,
    color: '#111',
  },
  optBtnOnB: {
    backgroundColor: '#111',
    color: colors.orange,
  },
  // .welcome.opt-a .logo.huge
  logoA: {
    color: colors.orange,
  },
  claim: {
    fontSize: 'clamp(19px, 2vw, 24px)',
    fontWeight: 400,
    letterSpacing: '-0.02em',
    marginTop: '34px',
    color: colors.mu,
  },
  claimB: {
    color: 'rgba(0, 0, 0, 0.55)',
  },
  claimInk: {
    color: colors.tx,
  },
  claimInkB: {
    color: '#111',
  },
  acts: {
    display: 'flex',
    gap: '10px',
    marginTop: '40px',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  actBtn: {
    minWidth: '190px',
  },
  ghost: {
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.28)',
    borderRadius: '99px',
    padding: '15px 22px',
    fontWeight: 600,
    fontSize: '15px',
    minWidth: '190px',
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.06)' },
  },
  ghostB: {
    borderColor: 'rgba(0, 0, 0, 0.4)',
    backgroundColor: { ':hover': 'rgba(0, 0, 0, 0.06)' },
  },
  foot: {
    position: 'absolute',
    bottom: '24px',
    fontSize: '12.5px',
    opacity: 0.45,
  },

  /* ——— Split / lado de marca / formulario ——— */
  split: {
    display: 'grid',
    gridTemplateColumns: { default: 'minmax(0, 1fr) minmax(0, 1fr)', [MQ.phone]: '1fr' },
    minHeight: '100vh',
  },
  brandside: {
    position: 'relative',
    padding: '30px 40px 40px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    backgroundColor: '#0a0a0a',
    color: colors.tx,
    borderRightWidth: '1px',
    borderRightStyle: 'solid',
    borderRightColor: colors.line,
    minHeight: { [MQ.phone]: '220px' },
  },
  brandsideB: {
    backgroundColor: colors.orange,
    color: '#111',
    borderRightWidth: 0,
  },
  logoBrand: {
    color: colors.orange,
  },
  logoBrandB: {
    color: '#111',
  },
  big: {
    marginTop: 'auto',
    fontFamily: fonts.cond,
    // Tamaño óptico 72 = el corte "Display" angosto de la versión vieja.
    fontVariationSettings: fonts.condVariation,
    fontWeight: 900,
    fontSize: { default: 'clamp(56px, 7vw, 100px)', [MQ.phone]: '56px' },
    lineHeight: 0.86,
    textTransform: 'uppercase',
    position: 'relative',
  },
  bigSpan: {
    fontWeight: 500,
    color: colors.mu,
  },
  bigSpanB: {
    color: 'rgba(0, 0, 0, 0.5)',
  },
  brandP: {
    marginTop: '18px',
    fontSize: '15px',
    maxWidth: '360px',
    position: 'relative',
    color: colors.mu,
  },
  brandPB: {
    color: 'rgba(0, 0, 0, 0.65)',
  },
  formside: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: { default: 'center', [MQ.phone]: 'flex-start' },
    padding: { default: '40px clamp(24px, 6vw, 96px)', [MQ.phone]: '28px 22px 40px' },
  },
  inner: {
    width: '100%',
    maxWidth: '440px',
    margin: '0 auto',
  },
  back: {
    position: { default: 'absolute', [MQ.phone]: 'static' },
    top: '24px',
    left: '24px',
    marginBottom: { default: 0, [MQ.phone]: '12px' },
  },
  formH1: {
    marginBottom: '26px',
  },
  stack: {
    display: 'grid',
    gap: '10px',
  },
  or: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    color: colors.fa,
    fontSize: '12px',
    margin: '18px 0',
  },
  orLine: {
    flex: 1,
    height: '1px',
    backgroundColor: colors.line,
  },
  gbtnGoogle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    width: '100%',
    padding: '14px',
    borderRadius: '99px',
    backgroundColor: {
      default: 'rgba(255, 255, 255, 0.06)',
      ':hover': 'rgba(255, 255, 255, 0.12)',
    },
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.16)',
    fontWeight: 600,
    fontSize: '15px',
  },
  gbtnGoogleIcon: {
    width: '18px',
    height: '18px',
  },
  switch: {
    marginTop: '22px',
    fontSize: '14px',
    color: colors.mu,
    textAlign: 'center',
  },
  switchBtn: {
    color: '#fff',
    fontWeight: 600,
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
  },

  /* ——— Código por correo (OTP) ——— */
  sent: {
    marginTop: '-12px',
    marginBottom: '22px',
    fontSize: '14.5px',
    lineHeight: 1.5,
    color: colors.mu,
  },
  sentMail: {
    color: colors.tx,
    fontWeight: 600,
    wordBreak: 'break-all',
  },
  code: {
    fontFamily: fonts.cond,
    fontWeight: 800,
    fontSize: '34px',
    letterSpacing: '0.42em',
    textAlign: 'center',
    paddingLeft: '0.42em',
    fontVariantNumeric: 'tabular-nums',
  },
  codeActs: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    marginTop: '18px',
    fontSize: '13.5px',
    color: colors.mu,
  },
  linkBtn: {
    color: { default: colors.tx, ':disabled': colors.fa },
    fontWeight: 600,
    textDecoration: 'underline',
    textUnderlineOffset: '3px',
    cursor: { default: 'pointer', ':disabled': 'default' },
  },
  // Pantalla de espera al volver de Google.
  wait: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    color: colors.mu,
    fontSize: '15px',
  },
  waitDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: colors.orange,
    animationName: pulse,
    animationDuration: '1.1s',
    animationIterationCount: 'infinite',
  },

  /* ——— Intro ——— */
  artside: {
    position: 'relative',
    display: 'grid',
    placeItems: 'center',
    padding: { default: '40px', [MQ.phone]: '24px' },
    borderRightWidth: { default: '1px', [MQ.phone]: '0' },
    borderRightStyle: 'solid',
    borderRightColor: colors.line,
    borderBottomWidth: { default: '0', [MQ.phone]: '1px' },
    borderBottomStyle: 'solid',
    borderBottomColor: colors.line,
    overflow: 'hidden',
  },
  stage: {
    width: { default: 'min(460px, 90%)', [MQ.phone]: 'min(320px, 90%)' },
    aspectRatio: 1,
    borderRadius: '40px',
    display: 'grid',
    placeItems: 'center',
    position: 'relative',
  },
  dots4: {
    display: 'flex',
    gap: '6px',
  },
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '99px',
    backgroundColor: colors.fa,
    transition: 'all 0.3s',
  },
  dotOn: {
    width: '22px',
    backgroundColor: '#fff',
  },
  introTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '40px',
  },
  introEn: {
    fontSize: '15px',
    color: colors.mu,
    marginTop: '16px',
  },
  introActs: {
    display: 'flex',
    gap: '10px',
    marginTop: '40px',
  },
  ibLg: {
    width: '52px',
    height: '52px',
  },
  flex1: {
    flex: 1,
  },
  skip: {
    fontSize: '14px',
    color: { default: colors.mu, ':hover': '#fff' },
  },

  /* ——— Crear perfil ——— */
  qwrap: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '28px 24px 40px',
  },
  qtop: {
    width: '100%',
    maxWidth: '640px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qbar: {
    width: '100%',
    maxWidth: '640px',
    height: '3px',
    borderRadius: '3px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginTop: '18px',
    overflow: 'hidden',
  },
  qbarFill: (pct: number) => ({
    display: 'block',
    height: '100%',
    backgroundColor: colors.orange,
    transition: 'width 0.4s',
    width: `${pct}%`,
  }),
  qbody: {
    width: '100%',
    maxWidth: '640px',
    marginTop: '8vh',
  },
  qH1: {
    marginBottom: '28px',
  },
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
    maxWidth: '640px',
    display: 'flex',
    justifyContent: 'flex-start',
    gap: '10px',
    marginTop: '40px',
  },
  pfBtn: {
    minWidth: '220px',
  },
  // "Ahora no" del paso de espacios: secundario, a la par del botón principal.
  ahoraNo: {
    minHeight: '48px',
    paddingLeft: '22px',
    paddingRight: '22px',
    fontSize: '15px',
  },
  pname: {
    maxWidth: '420px',
  },
  circles: {
    display: 'flex',
    gap: { default: '16px', [MQ.phone]: '12px' },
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
  // .entry .sq — monocromo en la entrada
  sqEntry: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    color: colors.tx,
  },
  /* ---------- Login y Registro en celular: una sola columna, más limpia ----------
     Ojo con StyleX: un estilo que pisa una propiedad la reemplaza ENTERA (también su default).
     Por eso cada "default" repite el valor de escritorio, y solo cambia en MQ.phone. */
  // Lado de marca sin bloque de color propio en celular: el fondo sigue igual hasta abajo.
  brandsideCompacto: {
    // display: contents en celular: sus partes (logo, título, subtítulo) pasan a ser hijos
    // directos de la columna (splitCompacto), junto con el formulario. Ver splitCompacto.
    display: { default: 'flex', [MQ.phone]: 'contents' },
    backgroundColor: { default: '#0a0a0a', [MQ.phone]: 'transparent' },
    borderRightWidth: { default: '1px', [MQ.phone]: 0 },
    minHeight: { default: 'auto', [MQ.phone]: 0 },
    padding: { default: '30px 40px 40px', [MQ.phone]: '18px 22px 0' },
  },
  // Lo mismo con la vista Naranja: en escritorio sigue naranja; en celular, fondo oscuro.
  brandsideCompactoB: {
    display: { default: 'flex', [MQ.phone]: 'contents' },
    backgroundColor: { default: colors.orange, [MQ.phone]: 'transparent' },
    color: { default: '#111', [MQ.phone]: colors.tx },
    borderRightWidth: 0,
    minHeight: { default: 'auto', [MQ.phone]: 0 },
    padding: { default: '30px 40px 40px', [MQ.phone]: '18px 22px 0' },
  },
  // Fila de arriba: botón volver (solo celular) + logo.
  brandTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    position: 'relative',
  },
  // Volver del lado de marca: solo en celular (en escritorio está en el formulario).
  backCelular: {
    display: { default: 'none', [MQ.phone]: 'grid' },
  },
  // Volver del formulario: se esconde en celular (ya está arriba, junto al logo).
  backEscritorio: {
    display: { default: 'grid', [MQ.phone]: 'none' },
  },
  // Vista Naranja en celular: logo naranja y "NUEVO." gris, porque el fondo es oscuro.
  logoCelularB: {
    color: { default: '#111', [MQ.phone]: colors.orange },
  },
  bigSpanCelularB: {
    color: { default: 'rgba(0, 0, 0, 0.5)', [MQ.phone]: colors.mu },
  },
  brandPCelularB: {
    color: { default: 'rgba(0, 0, 0, 0.65)', [MQ.phone]: colors.mu },
  },
  // En celular las dos partes (marca + formulario) van una debajo de la otra, sin estirarse:
  // si no, la grilla reparte el alto de la pantalla y deja un hueco antes del formulario.
  // En celular: UNA columna de todo el alto (100dvh, el alto real con la barra de Safari).
  // La marca, el formulario, su contenido y el <form> usan display: contents, así todas las
  // piezas son hijas directas de esta columna y fluyen de arriba hacia abajo:
  //   volver + logo · título y subtítulo · (48px) · Google, "o con tu correo", campos,
  //   botón y, 16px debajo, "¿No tenés cuenta?" / "¿Ya tenés cuenta?".
  // Sin márgenes automáticos: el espacio libre queda abajo. En pantallas bajas nada se encima
  // y la página hace scroll.
  splitCompacto: {
    display: { default: 'grid', [MQ.phone]: 'flex' },
    flexDirection: 'column',
    minHeight: { default: '100vh', [MQ.phone]: '100dvh' },
    padding: { default: 0, [MQ.phone]: '18px 22px calc(24px + env(safe-area-inset-bottom))' },
  },
  // Título: en celular con aire arriba (ya no está pegado al fondo del bloque).
  // Título en celular: pegado arriba, debajo del logo (empieza cerca de y = 130 en 390×844).
  bigCompacto: {
    marginTop: { default: 'auto', [MQ.phone]: 'clamp(40px, 9dvh, 88px)' },
  },
  // Segunda línea del título en celular: un poco más separada de la primera,
  // para que el círculo a mano rodee "NUEVO." sin cruzar "HOLA DE".
  accentCelular: {
    display: { default: 'none', [MQ.phone]: 'inline-block' },
    marginTop: '18px',
  },
  // El óvalo (Ink 'ovalo') se apoya en los bordes de esta caja. Con el relleno, la palabra
  // queda adentro con aire (también el punto final), y con el margen la caja empieza a
  // 28px del borde: el trazo (que ondula unos 10px afuera de la caja) queda dentro del margen de la pantalla.
  accentInk: {
    paddingLeft: '4px',
    paddingRight: '26px',
    paddingTop: '2px',
    paddingBottom: '2px',
    marginLeft: '6px',
  },
  // Dos versiones de una parte: una para escritorio y otra para celular.
  soloEscritorio: {
    display: { default: 'inline', [MQ.phone]: 'none' },
  },
  soloCelular: {
    display: { default: 'none', [MQ.phone]: 'inline' },
  },
  // Subtítulo: más cerca del título; deja lugar justo para el círculo a mano de "NUEVO.".
  brandPCompacto: {
    marginTop: { default: '18px', [MQ.phone]: '26px' },
    // (la separación con Google la pone googleCompacto: 48px)
  },
  // Formulario en celular: display contents (sus piezas van a la columna de splitCompacto).
  formsideCompacto: {
    display: { default: 'flex', [MQ.phone]: 'contents' },
  },
  innerCompacto: {
    display: { default: 'block', [MQ.phone]: 'contents' },
  },
  // "Continuar con Google": abre el bloque del formulario, 48px debajo del subtítulo.
  googleCompacto: {
    marginTop: { default: 0, [MQ.phone]: '48px' },
  },
  // El <form> en celular: sus campos y su botón pasan a la columna (el envío funciona igual).
  formCompacto: {
    display: { default: 'grid', [MQ.phone]: 'contents' },
  },
  // Campos en celular: separados entre sí como en el formulario (gap de 10px).
  inputCompacto: {
    marginBottom: { default: 0, [MQ.phone]: '10px' },
  },
  // Botón principal: sigue a los campos (10px, como el gap del formulario: lo pone inputCompacto).
  botonCompacto: {
    marginTop: 0,
  },
  // "¿No tenés cuenta? Registrate": justo debajo del botón principal.
  switchCompacto: {
    marginTop: { default: '22px', [MQ.phone]: '16px' },
  },
  // Título del formulario y "Sin contraseñas…": se esconden en celular.
  ocultoEnCelular: {
    display: { default: 'block', [MQ.phone]: 'none' },
  },
  // .entry .circ.on .sq
  sqEntryOn: {
    backgroundColor: '#111',
    color: '#fff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#111',
  },
});
