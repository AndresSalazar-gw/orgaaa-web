'use client';
/* =========================================================
   ORGAAA · LANDING · HERO (caos → orden)
   La sección es más alta que la pantalla y su contenido queda fijo (sticky) mientras se scrollea:
   los mensajes desordenados (audio, texto, foto) se acomodan solos en una lista de tareas.
   El avance sale de --q (ver useProgreso): 0 = caos, 1 = orden. Nada se redibuja en React.
   Con menos movimiento pedido: la sección mide una pantalla y se ve directo ordenada.
   ========================================================= */
import { useRef, type CSSProperties } from 'react';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import { Ink } from '@/components/sketch';
import { MQ } from '@/styles/media.stylex';
import { colors, fonts } from '@/styles/tokens.stylex';
import { st as base } from './landing.styles';
import { CAOS } from './textos';
import { useProgreso } from './use-scroll';

const entra = stylex.keyframes({
  from: { opacity: 0, transform: 'translateY(14px)' },
  to: { opacity: 1, transform: 'none' },
});

const st = stylex.create({
  wrap: {
    position: 'relative',
    height: { default: '210svh', [MQ.motion]: 'auto' },
  },
  sticky: {
    position: { default: 'sticky', [MQ.motion]: 'relative' },
    top: 0,
    height: { default: '100svh', [MQ.motion]: 'auto' },
    minHeight: { default: '560px', [MQ.motion]: '100svh' },
    display: 'grid',
    gridTemplateRows: { default: 'auto auto 1fr', [MQ.desk]: 'auto 1fr' },
    gridTemplateColumns: { default: '1fr', [MQ.desk]: '1.05fr 1fr' },
    columnGap: '48px',
    paddingTop: '14px',
    paddingBottom: { default: '18px', [MQ.desk]: '40px' },
    paddingLeft: { default: '22px', [MQ.desk]: '48px' },
    paddingRight: { default: '22px', [MQ.desk]: '48px' },
    maxWidth: '1200px',
    marginLeft: 'auto',
    marginRight: 'auto',
    overflow: 'hidden',
  },
  // Resplandor naranja de fondo.
  glow: {
    position: 'absolute',
    top: '-20%',
    right: '-30%',
    width: '90vmax',
    height: '90vmax',
    borderRadius: '50%',
    backgroundImage: 'radial-gradient(closest-side, rgba(239, 122, 53, 0.22), rgba(239, 122, 53, 0) 70%)',
    pointerEvents: 'none',
    opacity: 'calc(0.4 + 0.6 * var(--q, 0))',
  },
  top: {
    gridColumn: '1 / -1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: '48px',
    position: 'relative',
    zIndex: 2,
  },
  logo: {
    fontSize: '28px',
    color: colors.orange,
  },
  login: {
    fontSize: '13px',
    fontWeight: 500,
    color: { default: colors.mu, ':hover': colors.tx },
    textDecoration: 'none',
    paddingTop: '8px',
    paddingBottom: '8px',
    paddingLeft: '12px',
    paddingRight: '12px',
    borderRadius: '99px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.line,
  },
  copy: {
    position: 'relative',
    zIndex: 2,
    alignSelf: { default: 'start', [MQ.desk]: 'center' },
    paddingTop: { default: '18px', [MQ.desk]: '0' },
    animationName: { default: entra, [MQ.motion]: 'none' },
    animationDuration: '0.8s',
    animationTimingFunction: 'cubic-bezier(.2,.7,.2,1)',
    animationFillMode: 'both',
  },
  h1: {
    fontFamily: fonts.cond,
    fontVariationSettings: fonts.condVariation,
    fontWeight: 800,
    textTransform: 'uppercase',
    fontSize: { default: 'clamp(54px, 16vw, 84px)', [MQ.desk]: 'clamp(68px, 6.4vw, 104px)' },
    lineHeight: 0.88,
  },
  h1Acento: {
    color: colors.orange,
    whiteSpace: 'nowrap',
  },
  sub: {
    marginTop: { default: '14px', [MQ.desk]: '22px' },
    fontSize: { default: '16.5px', [MQ.desk]: '20px' },
    lineHeight: 1.45,
    color: colors.mu,
    maxWidth: '27em',
  },
  acts: {
    marginTop: { default: '18px', [MQ.desk]: '30px' },
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    flexWrap: 'wrap',
  },
  ctaCel: {
    width: { default: '100%', [MQ.desk]: 'auto' },
  },
  pista: {
    display: { default: 'none', [MQ.desk]: 'inline' },
    fontSize: '13px',
    color: colors.fa,
  },

  /* ——— Escena ——— */
  scene: {
    position: 'relative',
    zIndex: 1,
    containerType: 'size',
    minHeight: '270px',
    marginTop: { default: '18px', [MQ.desk]: '0' },
    gridRow: { default: 'auto', [MQ.desk]: '2' },
    gridColumn: { default: 'auto', [MQ.desk]: '2' },
    // container-type: size necesita una altura que no dependa del contenido:
    // en celular la escena se estira y ocupa lo que queda de la pantalla (fila 1fr).
    height: { default: 'auto', [MQ.desk]: 'min(560px, 70svh)' },
    alignSelf: { default: 'stretch', [MQ.desk]: 'center' },
  },
  // Garabato del caos (se borra al ordenar).
  garabato: {
    position: 'absolute',
    top: '6%',
    left: '0',
    width: '100%',
    height: '88%',
    opacity: 'calc(0.55 - 0.9 * var(--q, 0))',
    pointerEvents: 'none',
  },
  // Cada mensaje: --cx/--cy/--cr = posición en el caos; --ox/--oy = lugar en la lista.
  chip: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '86cqw',
    height: '15cqh',
    minHeight: '44px',
    maxHeight: '64px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    paddingLeft: '12px',
    paddingRight: '12px',
    borderRadius: '16px',
    backgroundColor: 'rgba(22, 22, 24, 0.92)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    boxShadow: '0 18px 40px -22px rgba(0, 0, 0, 0.9)',
    transform:
      'translate3d(calc((var(--cx) + (var(--ox) - var(--cx)) * var(--q, 0)) * 1cqw), calc((var(--cy) + (var(--oy) - var(--cy)) * var(--q, 0)) * 1cqh), 0) rotate(calc(var(--cr) * (1 - var(--q, 0)) * 1deg)) scale(calc(0.9 + 0.1 * var(--q, 0)))',
    willChange: 'transform',
  },
  // Casilla de tarea: aparece al ordenarse.
  casilla: {
    flexShrink: 0,
    width: '20px',
    height: '20px',
    borderRadius: '50%',
    borderWidth: '2px',
    borderStyle: 'solid',
    opacity: 'calc(var(--q, 0) * 1.4 - 0.3)',
  },
  textos: {
    flexGrow: 1,
    minWidth: 0,
    display: 'grid',
  },
  // El mensaje crudo y la tarea ordenada ocupan el mismo lugar y se cruzan.
  raw: {
    gridArea: '1 / 1',
    fontSize: '14px',
    color: colors.mu,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    opacity: 'calc(1 - var(--q, 0) * 1.8)',
  },
  orden: {
    gridArea: '1 / 1',
    fontSize: '14.5px',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    opacity: 'calc(var(--q, 0) * 1.8 - 0.8)',
  },
  meta: {
    flexShrink: 0,
    fontSize: '12px',
    color: colors.mu,
    fontVariantNumeric: 'tabular-nums',
    opacity: 'calc(var(--q, 0) * 2 - 1)',
  },
  tipo: {
    flexShrink: 0,
    width: '22px',
    height: '22px',
    display: 'grid',
    placeItems: 'center',
    color: '#25d366',
    opacity: 'calc(1 - var(--q, 0) * 1.6)',
    marginRight: '-28px',
  },
  // "así, solito" a mano, al final.
  nota: {
    position: 'absolute',
    right: '2cqw',
    bottom: '-2cqh',
    transform: 'rotate(-4deg)',
    opacity: 'calc(var(--q, 0) * 3 - 2)',
  },
});

// IconoTipo() = el ícono del mensaje en WhatsApp (audio, foto o texto).
function IconoTipo({ tipo }: { tipo: string }) {
  if (tipo === 'audio')
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </svg>
    );
  if (tipo === 'foto')
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <rect x="3" y="6" width="18" height="14" rx="3" />
        <circle cx="12" cy="13" r="3.5" />
        <path d="M8 6l1.5-2h5L16 6" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  );
}

// Hero() es la primera pantalla: titular, CTA y la escena caos → orden.
export default function Hero({ ctaRef }: { ctaRef?: React.Ref<HTMLAnchorElement> }) {
  const wrap = useRef<HTMLElement>(null);
  useProgreso(wrap);
  return (
    <section ref={wrap} {...stylex.props(st.wrap)} aria-label="Orga">
      <div {...stylex.props(st.sticky)}>
        <span {...stylex.props(st.glow)} aria-hidden="true" />
        <header {...stylex.props(st.top)}>
          <Logo xstyle={st.logo} />
          {/* Para el equipo: el registro público está cerrado. */}
          <a href="/iniciar-sesion" {...stylex.props(st.login)}>
            Iniciar sesión
          </a>
        </header>
        <div {...stylex.props(st.copy)}>
          <h1 {...stylex.props(st.h1)}>
            Del caos,
            <br />
            <Ink kind="under" k="landing-hero" xstyle={st.h1Acento}>
              te ordenaaa.
            </Ink>
          </h1>
          <p {...stylex.props(st.sub)}>
            Le escribís a Orga por WhatsApp —un texto, un audio, una foto— y tu día aparece ordenado.
          </p>
          <div {...stylex.props(st.acts)}>
            <a ref={ctaRef} href="#lista" {...stylex.props(base.cta, st.ctaCel)}>
              Unirme a la lista de espera
            </a>
            <span {...stylex.props(st.pista)}>Scrolleá y mirá cómo se ordena ↓</span>
          </div>
        </div>
        <div {...stylex.props(st.scene)} aria-hidden="true">
          <svg viewBox="0 0 300 200" preserveAspectRatio="none" {...stylex.props(st.garabato)}>
            <path
              d="M20 120c30-80 70 40 40-30s-50 70 15 30 40-90 65-15-80 55-25 40 55-80 30-15-70 40 0 15 60-60 80-10-40 60 20 30 50-70 40-20"
              fill="none"
              stroke="#fff"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
          {CAOS.map((c) => {
            const vars = {
              '--cx': c.cx,
              '--cy': c.cy,
              '--cr': c.rot,
              '--ox': 7,
              '--oy': 3 + c.rank * 19,
            } as CSSProperties;
            const p = stylex.props(st.chip);
            return (
              <div key={c.orden} className={p.className} style={{ ...p.style, ...vars }}>
                <span {...stylex.props(st.tipo)}>
                  <IconoTipo tipo={c.tipo} />
                </span>
                <span className={stylex.props(st.casilla).className} style={{ borderColor: c.color }} />
                <span {...stylex.props(st.textos)}>
                  <span {...stylex.props(st.raw)}>{c.raw}</span>
                  <span {...stylex.props(st.orden)}>{c.orden}</span>
                </span>
                <span {...stylex.props(st.meta)}>{c.meta}</span>
              </div>
            );
          })}
          <span {...stylex.props(base.mano, st.nota)}>así, solito ✳</span>
        </div>
      </div>
    </section>
  );
}
