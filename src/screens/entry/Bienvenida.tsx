'use client';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import { Ink, WelcomeScribble } from '@/components/sketch';
import { go } from '@/lib/routes';
import { setOpt } from '@/state/actions';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { brandOpt, type BrandOpt } from './actions';
import { st } from './entry.styles';

// Vistas de la bienvenida. La primera es la de por defecto.
const BRAND_OPTS: [BrandOpt, string][] = [
  ['a', 'Noche'],
  ['b', 'Naranja'],
];

// colorDelClaim() elige el naranja del tachón, o negro si la vista es Naranja.
function colorDelClaim(opt: BrandOpt): string {
  switch (opt) {
    case 'b':
      return '#111';
    case 'a':
      return '#EF7A35';
    default: {
      const _n: never = opt;
      return _n;
    }
  }
}

// estiloDelLogo() pinta el ORGAAA según la vista (a naranja, b hereda).
function estiloDelLogo(opt: BrandOpt) {
  switch (opt) {
    case 'a':
      return st.logoA;
    case 'b':
      return undefined;
    default: {
      const _n: never = opt;
      return _n;
    }
  }
}

// Bienvenida() es la pantalla 1: Bienvenido a Orga, con las 2 vistas (Noche / Naranja).
export default function Bienvenida() {
  const opt = brandOpt(useS((s) => s.brandOpt));
  const isB = opt === 'b';
  return (
    <div {...stylex.props(st.welcome, isB && st.welcomeB)}>
      <div {...stylex.props(st.top)}>
        <span {...stylex.props(st.optsw, isB && st.optswB)}>
          <span {...stylex.props(st.optswLabel)}>Vistas</span>
          {BRAND_OPTS.map(([k, l]) => (
            <button
              key={k}
              type="button"
              {...stylex.props(st.optBtn, opt === k && st.optBtnOn, opt === k && isB && st.optBtnOnB)}
              onClick={() => setOpt(k)}
            >
              {l}
            </button>
          ))}
        </span>
        {/* El link "Iniciar sesión" de arriba a la derecha se quitó: ya está el botón principal abajo. */}
      </div>
      <WelcomeScribble>
        <Logo size="huge" xstyle={estiloDelLogo(opt)} />
      </WelcomeScribble>
      <p {...stylex.props(st.claim, isB && st.claimB)}>
        Del caos,{' '}
        <Ink kind="under" k={`claim-${opt}`} color={colorDelClaim(opt)} xstyle={isB ? st.claimInkB : st.claimInk}>
          te ordenaaa.
        </Ink>
      </p>
      <div {...stylex.props(st.acts)}>
        <button
          type="button"
          {...stylex.props(isB ? ui.kbtn : ui.wbtn, st.actBtn)}
          onClick={() => window.location.assign('/#lista')}
        >
          Unirme a la lista de espera
        </button>
        <button type="button" {...stylex.props(st.ghost, isB && st.ghostB)} onClick={() => go('iniciar-sesion')}>
          Iniciar sesión
        </button>
      </div>
      <p {...stylex.props(st.foot)}>Para quienes estudian y trabajan.</p>
    </div>
  );
}
