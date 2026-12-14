'use client';
/* =========================================================
   ORGAAA · LANDING PÚBLICA ("/")
   Scroll storytelling en 8 partes: hero (caos → orden) · cómo funciona · Orga inteligente ·
   aprende de tu ritmo · en todas partes · Teams · planes · lista de espera.
   Mobile-first: la mayoría llega desde el QR del evento con el celular.
   En celular, cuando el botón del hero sale de pantalla aparece un botón flotante hasta llegar al formulario.
   ========================================================= */
import { useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import { MQ } from '@/styles/media.stylex';
import { colors } from '@/styles/tokens.stylex';
import { Aparece, Trazo } from './aparece';
import Formulario from './formulario';
import Hero from './hero';
import { st as base } from './landing.styles';
import { ComoFunciona, Inteligente, Planes, Ritmo, Teams, TodasPartes } from './secciones';
import { useEnPantalla } from './use-scroll';

const st = stylex.create({
  lista: {
    scrollMarginTop: '20px',
    paddingBottom: '40px',
  },
  pie: {
    marginTop: '60px',
    paddingTop: '28px',
    paddingBottom: '110px',
    paddingLeft: '22px',
    paddingRight: '22px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colors.line,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    flexWrap: 'wrap',
    maxWidth: '1120px',
    marginLeft: 'auto',
    marginRight: 'auto',
    fontSize: '13px',
    color: colors.fa,
  },
  pieLogo: { fontSize: '22px', color: colors.mu },
  pieLink: { color: { default: colors.mu, ':hover': colors.tx }, textDecoration: 'none' },
  // Botón flotante (solo celular).
  flota: {
    position: 'fixed',
    left: '16px',
    right: '16px',
    bottom: 'calc(14px + env(safe-area-inset-bottom))',
    zIndex: 20,
    display: { default: 'flex', [MQ.desk]: 'none' },
    transitionProperty: 'opacity, transform',
    transitionDuration: { default: '0.3s', [MQ.motion]: '0s' },
  },
  flotaOff: {
    opacity: 0,
    transform: 'translateY(20px)',
    pointerEvents: 'none',
  },
  flotaBtn: { width: '100%' },
});

export default function Landing() {
  const cta = useRef<HTMLAnchorElement>(null);
  const form = useRef<HTMLElement>(null);
  const ctaVisible = useEnPantalla(cta);
  const formVisible = useEnPantalla(form);
  const flotante = !ctaVisible && !formVisible;

  return (
    <main {...stylex.props(base.page)}>
      <Hero ctaRef={cta} />
      <ComoFunciona />
      <Inteligente />
      <Ritmo />
      <TodasPartes />
      <Teams />
      <Planes />
      <section id="lista" ref={form} {...stylex.props(base.sec, st.lista)}>
        <Aparece>
          <div {...stylex.props(base.eyebrow)}>Lista de espera</div>
          <h2 {...stylex.props(base.h2)}>
            Guardá tu{' '}
            <Trazo kind="circle" k="lista-lugar">
              lugar.
            </Trazo>
          </h2>
          <p {...stylex.props(base.lead)}>Estamos abriendo Orga de a poco. Anotate y te avisamos cuando sea tu turno.</p>
        </Aparece>
        <Formulario />
      </section>
      <footer {...stylex.props(st.pie)}>
        <Logo xstyle={st.pieLogo} />
        <span>Del caos, te ordenaaa.</span>
        <a href="/iniciar-sesion" {...stylex.props(st.pieLink)}>
          Iniciar sesión (equipo)
        </a>
      </footer>
      <div {...stylex.props(st.flota, !flotante && st.flotaOff)} aria-hidden={!flotante}>
        <a href="#lista" tabIndex={flotante ? 0 : -1} {...stylex.props(base.cta, st.flotaBtn)}>
          Unirme a la lista de espera
        </a>
      </div>
    </main>
  );
}
