'use client';
import type { MouseEvent, ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import { Ink, IntroArt } from '@/components/sketch';
import { go } from '@/lib/routes';
import { useS } from '@/state/store';
import { recapNext, recapPrev, share } from './actions';
import { st } from './cuenta.styles';

type Slide = {
  bg: string;
  fg: string;
  k: string;
  big: ReactNode;
  sub: string;
};

// recapSlides() las 6 historias del Recap (como Spotify Wrapped).
function recapSlides(closed: number): Slide[] {
  return [
    { bg: '#EF7A35', fg: '#111', k: 'Tu Recap', big: <>Tu semana<br />en Orga</>, sub: 'Tocá para seguir →' },
    {
      bg: '#111',
      fg: '#fff',
      k: 'Cerraste',
      big: (
        <>
          <Ink kind="circle" k={`rc-${23 + closed}`}>
            {23 + closed}
          </Ink>
          <br />
          tareas
        </>
      ),
      sub: 'Más que la semana pasada. Así sí.',
    },
    { bg: '#D8F35B', fg: '#111', k: 'Tu app más ruidosa', big: <>Whats<br />App</>, sub: '41 mensajes se volvieron 12 tareas.' },
    { bg: '#FF6FCF', fg: '#111', k: 'Tu mejor hora', big: <>8:30<br />p. m.</>, sub: 'Ahí arrancás todo. Te guardamos ese rato.' },
    { bg: '#111', fg: '#fff', k: 'Lo que más pospusiste', big: <>Leer cap. 4<br />Kotler</>, sub: '5 veces. Sin culpa. Esta semana sí.' },
    {
      bg: '#EF7A35',
      fg: '#111',
      k: 'Tu tipo',
      big: (
        <>
          Arranca
          <br />
          tarde,
          <br />
          cierra
          <br />
          fuerte.
        </>
      ),
      sub: 'Compartilo y etiquetá a tu grupo.',
    },
  ];
}

// recapDeco() mancha o círculo a mano según la lámina (indices 0, 2, 3, 5).
function RecapDeco({ i }: { i: number }) {
  switch (i) {
    case 0:
      return <IntroArt k="splat" color="#111" seed={5} variant="rdeco" />;
    case 1:
      return null;
    case 2:
      return <IntroArt k="splat" color="#111" seed={12} variant="rdeco" />;
    case 3:
      return <IntroArt k="circle" color="#111" variant="rdeco" />;
    case 4:
      return null;
    case 5:
      return <IntroArt k="splat" color="#111" seed={19} variant="rdeco" />;
    default:
      return null;
  }
}

// stop() evita que el clic del overlay (cerrar) se coma el de la historia.
function stop(e: MouseEvent) {
  e.stopPropagation();
}

// Recap() dibuja la historia actual en pantalla completa.
export default function Recap() {
  const closed = useS((s) => s.closed);
  const recapI = useS((s) => s.recapI);
  const SL = recapSlides(closed);
  const i = recapI || 0;
  const s = SL[i] ?? SL[0];

  return (
    <div {...stylex.props(st.recapwrap)} onClick={() => go('progreso')}>
      <button
        type="button"
        {...stylex.props(st.rnav, st.rnavL)}
        onClick={(e) => {
          stop(e);
          recapPrev();
        }}
        aria-label="Anterior"
      >
        ‹
      </button>
      <div
        {...stylex.props(st.recap, st.recapColors(s.bg, s.fg))}
        onClick={(e) => {
          stop(e);
          recapNext();
        }}
      >
        <div {...stylex.props(st.rbars)}>
          {SL.map((_, j) => (
            <i key={j} {...stylex.props(st.rbar, (j < i || j === i) && st.rbarOn)} />
          ))}
        </div>
        <div {...stylex.props(st.rtop)}>
          <Logo xstyle={st.logo24} />
          <button
            type="button"
            {...stylex.props(st.rx)}
            onClick={(e) => {
              stop(e);
              go('progreso');
            }}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>
        <div {...stylex.props(st.rk)}>{s.k}</div>
        <div {...stylex.props(st.rbig)}>{s.big}</div>
        <div {...stylex.props(st.rsub)}>{s.sub}</div>
        <button
          type="button"
          {...stylex.props(st.rshare)}
          onClick={(e) => {
            stop(e);
            share();
          }}
        >
          <span {...stylex.props(st.rshareSpan, st.rshareFg(s.fg))}>Compartir ↗</span>
        </button>
        <RecapDeco i={i} />
      </div>
      <button
        type="button"
        {...stylex.props(st.rnav, st.rnavR)}
        onClick={(e) => {
          stop(e);
          recapNext();
        }}
        aria-label="Siguiente"
      >
        ›
      </button>
    </div>
  );
}
