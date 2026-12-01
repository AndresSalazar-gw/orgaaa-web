'use client';
import * as stylex from '@stylexjs/stylex';
import { IntroArt } from '@/components/sketch';
import { INTRO } from '@/lib/data';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import type { ArtKey } from '@/lib/sketch';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { introNext, introPrev } from './actions';
import { st } from './entry.styles';
import FormSide from './form-side';
import { ico } from './ico';

// artDe() asegura que el dibujo de la pestaña es una clave que IntroArt entiende.
function artDe(k: string): ArtKey {
  switch (k) {
    case 'chaos':
    case 'apps':
    case 'pick':
    case 'track':
    case 'done':
    case 'splat':
    case 'circle':
      return k;
    default:
      return 'chaos';
  }
}

// pasoIntro() recorta el índice a las 4 pestañas.
function pasoIntro(n: number): number {
  if (n <= 0) return 0;
  if (n >= INTRO.length) return INTRO.length - 1;
  return n;
}

// Intro() son 4 pestañas con puntos de avance.
export default function Intro() {
  const i = pasoIntro(useS((s) => s.introI) || 0);
  const T = INTRO[i] ?? INTRO[0];
  return (
    <div {...stylex.props(st.split)}>
      <div {...stylex.props(st.artside)}>
        <div {...stylex.props(ui.glass, st.stage)}>
          <IntroArt k={artDe(T.art)} />
        </div>
      </div>
      <FormSide>
        <div {...stylex.props(st.introTop)}>
          <div {...stylex.props(st.dots4)}>
            {INTRO.map((_, j) => (
              <i key={j} {...stylex.props(st.dot, j === i && st.dotOn)} />
            ))}
          </div>
          <button type="button" {...stylex.props(st.skip)} onClick={() => go('crear-perfil')}>
            Saltar
          </button>
        </div>
        <h1 {...stylex.props(ui.h1, st.formH1)}>
          {T.t}
          <br />
          <span {...stylex.props(ui.h1Span)}>{T.s}</span>
        </h1>
        <p {...stylex.props(st.introEn)}>{T.en}</p>
        <div {...stylex.props(st.introActs)}>
          {i > 0 ? (
            <button
              type="button"
              {...stylex.props(ui.glass, ui.ib, st.ibLg)}
              onClick={introPrev}
              aria-label="Atrás"
            >
              {ico(I.back, ui.ibIcon)}
            </button>
          ) : null}
          <button type="button" {...stylex.props(ui.wbtn, st.flex1)} onClick={introNext}>
            {i === 3 ? 'Crear perfil' : 'Siguiente'}
          </button>
        </div>
      </FormSide>
    </div>
  );
}
