/* =========================================================
   ORGAAA · LANDING · ESTILOS COMPARTIDOS (mobile-first)
   Por defecto = celular (la mayoría entra desde el QR). [MQ.desk] suma lo de escritorio.
   [MQ.motion] = la persona pidió menos movimiento: todo aparece quieto.
   ========================================================= */
import * as stylex from '@stylexjs/stylex';
import { MQ } from '@/styles/media.stylex';
import { colors, fonts } from '@/styles/tokens.stylex';

export const st = stylex.create({
  page: {
    position: 'relative',
    minHeight: '100vh',
    backgroundColor: colors.bg,
    color: colors.tx,
    fontFamily: fonts.sans,
    overflowX: 'clip',
  },
  // Sección estándar.
  sec: {
    position: 'relative',
    paddingTop: { default: '88px', [MQ.desk]: '140px' },
    paddingBottom: { default: '24px', [MQ.desk]: '40px' },
    paddingLeft: { default: '22px', [MQ.desk]: '48px' },
    paddingRight: { default: '22px', [MQ.desk]: '48px' },
    maxWidth: '1120px',
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  // Etiqueta chica arriba del título ("Cómo funciona").
  eyebrow: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13px',
    fontWeight: 600,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: colors.orange,
    marginBottom: '16px',
  },
  h2: {
    fontFamily: fonts.cond,
    fontVariationSettings: fonts.condVariation,
    fontWeight: 800,
    textTransform: 'uppercase',
    fontSize: { default: 'clamp(44px, 12vw, 64px)', [MQ.desk]: '88px' },
    lineHeight: 0.92,
    letterSpacing: '0.005em',
    maxWidth: '16ch',
  },
  h2Mu: {
    color: colors.mu,
  },
  lead: {
    marginTop: '18px',
    fontSize: { default: '17px', [MQ.desk]: '20px' },
    lineHeight: 1.5,
    color: colors.mu,
    maxWidth: '36em',
  },
  // Notita escrita a mano (Caveat).
  mano: {
    fontFamily: fonts.hand,
    fontWeight: 700,
    color: colors.orange,
    fontSize: '24px',
    lineHeight: 1,
  },
  // "Próximamente"
  pronto: {
    display: 'inline-flex',
    alignItems: 'center',
    paddingTop: '5px',
    paddingBottom: '5px',
    paddingLeft: '11px',
    paddingRight: '11px',
    borderRadius: '99px',
    fontSize: '12px',
    fontWeight: 600,
    letterSpacing: '0.02em',
    textTransform: 'none',
    color: '#111',
    backgroundColor: colors.lime,
  },
  // Tarjeta de vidrio.
  card: {
    position: 'relative',
    borderRadius: '24px',
    backgroundColor: 'rgba(255, 255, 255, 0.045)',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.line,
    padding: { default: '22px', [MQ.desk]: '28px' },
  },
  // Botón principal (naranja) de la landing.
  cta: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    minHeight: '54px',
    paddingLeft: '26px',
    paddingRight: '26px',
    borderRadius: '99px',
    fontSize: '16px',
    fontWeight: 600,
    color: '#111',
    backgroundColor: { default: colors.orange, ':hover': '#ff8a45' },
    textDecoration: 'none',
    transition: 'transform 0.15s, background-color 0.2s',
    transform: { default: 'none', ':active': 'scale(0.98)' },
    boxShadow: '0 14px 40px -14px rgba(239, 122, 53, 0.7)',
  },

  /* ——— Aparecer al scrollear ——— */
  rev: {
    opacity: { default: 0, [MQ.motion]: 1, '@media (scripting: none)': 1 },
    transform: { default: 'translateY(26px)', [MQ.motion]: 'none', '@media (scripting: none)': 'none' },
    transitionProperty: 'opacity, transform',
    transitionDuration: { default: '0.7s', [MQ.motion]: '0s' },
    transitionTimingFunction: 'cubic-bezier(.2,.7,.2,1)',
  },
  revOn: {
    opacity: 1,
    transform: 'none',
  },
  delay: (ms: number) => ({ transitionDelay: `${ms}ms` }),
});
