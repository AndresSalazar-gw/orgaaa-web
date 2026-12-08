'use client';
import * as stylex from '@stylexjs/stylex';
import { bgKey, type BgKey } from '@/chrome/bg';
import { BgManchas, BgTinta } from '@/components/sketch';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import { MQ } from '@/styles/media.stylex';

// Keyframe drift declarado aquí: StyleX no deja importar keyframes a stylex.create() de otro archivo.
const drift = stylex.keyframes({
  to: {
    transform: 'translate(-40px, 50px) rotate(8deg)',
  },
});

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const st = stylex.create({
  // .fx — luz de fondo detrás del vidrio.
  fx: {
    position: 'fixed',
    inset: 0,
    zIndex: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  // body.brand .fx (ruta bienvenida)
  hide: {
    display: 'none',
  },
  // Garabato del fondo 'Tinta': un recuadro chico arriba a la derecha que se mueve CON la página
  // (no fijo), así nunca queda encima de títulos, campos o tarjetas al hacer scroll.
  tinta: {
    position: 'absolute',
    top: { default: '12px', [MQ.phone]: '10px' },
    right: { default: '24px', [MQ.phone]: '16px' },
    width: { default: '200px', [MQ.phone]: '130px' },
    height: { default: '40px', [MQ.phone]: '30px' },
    zIndex: 0,
    pointerEvents: 'none',
  },
  // .fx i
  orb: {
    position: 'absolute',
    borderRadius: '50%',
    display: 'none',
  },
  show: {
    display: 'block',
  },
  // .fx .a
  a: {
    width: '1100px',
    height: '1100px',
    right: '-620px',
    top: '-360px',
    borderWidth: '70px',
    borderStyle: 'solid',
    borderColor: 'rgba(239, 122, 53, 0.45)',
    filter: 'blur(40px)',
    animationName: drift,
    animationDuration: '18s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
  },
  // .fx .b
  b: {
    width: '940px',
    height: '940px',
    right: '-560px',
    top: '-280px',
    borderWidth: '12px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 220, 190, 0.25)',
    filter: 'blur(8px)',
    animationName: drift,
    animationDuration: '18s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
  },
  // .fx .c
  c: {
    width: '520px',
    height: '520px',
    left: '-200px',
    bottom: '-200px',
    backgroundImage: 'radial-gradient(circle, rgba(239, 122, 53, 0.35), transparent 70%)',
    filter: 'blur(30px)',
  },
  // .fx .d
  d: {
    width: '360px',
    height: '140px',
    left: '30%',
    top: '42%',
    backgroundColor: 'rgba(255, 150, 70, 0.18)',
    filter: 'blur(70px)',
    transform: 'rotate(-20deg)',
  },
  // .fx .e (aurora)
  eAurora: {
    width: '900px',
    height: '700px',
    right: '-200px',
    top: '-260px',
    backgroundImage: 'radial-gradient(circle, rgba(239, 122, 53, 0.6), transparent 65%)',
    filter: 'blur(60px)',
    animationName: drift,
    animationDuration: '16s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
  },
  // body.bg-liso/reticula .fx .e
  eSoft: {
    width: '700px',
    height: '520px',
    right: '-260px',
    top: '-240px',
    left: 'auto',
    bottom: 'auto',
    backgroundImage: 'radial-gradient(circle, rgba(239, 122, 53, 0.32), transparent 65%)',
    filter: 'blur(70px)',
    animationName: 'none',
  },
  // .fx .f
  f: {
    width: '600px',
    height: '500px',
    left: '20%',
    top: '30%',
    backgroundImage: 'radial-gradient(circle, rgba(255, 176, 103, 0.22), transparent 65%)',
    filter: 'blur(70px)',
    animationName: drift,
    animationDuration: '22s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
    animationDirection: 'alternate-reverse',
  },
  // .fx .g
  g: {
    width: '800px',
    height: '600px',
    left: '-260px',
    bottom: '-280px',
    backgroundImage: 'radial-gradient(circle, rgba(170, 55, 10, 0.55), transparent 65%)',
    filter: 'blur(60px)',
    animationName: drift,
    animationDuration: '19s',
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
    animationDirection: 'alternate',
  },
  // .fx .grain (manchas / horizonte)
  grainHeavy: {
    display: 'block',
    position: 'absolute',
    inset: 0,
    opacity: 0.09,
    mixBlendMode: 'overlay',
    backgroundImage: GRAIN,
  },
  // body.bg-liso/degradado/tinta .fx .grain
  grainLight: {
    display: 'block',
    position: 'absolute',
    inset: 0,
    opacity: 0.07,
    mixBlendMode: 'overlay',
    backgroundImage: GRAIN,
  },
  bgLiso: {
    backgroundColor: '#0a0a0b',
  },
  bgDegradado: {
    backgroundImage: 'linear-gradient(180deg, #050505 0%, #0b0806 50%, #24110a 100%)',
  },
  bgTinta: {
    backgroundColor: '#080808',
  },
  // body.bg-reticula .fx + ::before (puntos)
  bgReticula: {
    backgroundColor: '#070707',
    '::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.09) 1px, transparent 1.3px)',
      backgroundSize: '24px 24px',
      maskImage: 'linear-gradient(180deg, #000 0%, rgba(0, 0, 0, 0.35) 100%)',
    },
  },
  // body.bg-horizonte .fx ::before / ::after
  horizonte: {
    '::before': {
      content: '""',
      position: 'absolute',
      left: '-20%',
      right: '-20%',
      bottom: '-38vh',
      height: '80vh',
      borderRadius: '50%',
      backgroundImage:
        'radial-gradient(ellipse at 50% 30%, rgba(239, 122, 53, 0.55), rgba(239, 122, 53, 0.12) 45%, transparent 70%)',
      filter: 'blur(30px)',
    },
    '::after': {
      content: '""',
      position: 'absolute',
      left: '10%',
      right: '10%',
      bottom: '20vh',
      height: '2px',
      backgroundImage: 'linear-gradient(90deg, transparent, rgba(255, 200, 150, 0.35), transparent)',
      filter: 'blur(1px)',
    },
  },
});

type Orbs = {
  a: boolean;
  b: boolean;
  c: boolean;
  d: boolean;
  e: 'aurora' | 'soft' | false;
  f: boolean;
  g: boolean;
};

// orbsOf() decide qué aros de luz se ven según el fondo.
function orbsOf(bg: BgKey): Orbs {
  switch (bg) {
    case 'aurora':
      return { a: false, b: false, c: true, d: false, e: 'aurora', f: true, g: true };
    case 'liso':
    case 'reticula':
      return { a: false, b: false, c: false, d: false, e: 'soft', f: false, g: false };
    case 'tinta':
    case 'degradado':
    case 'manchas':
    case 'horizonte':
      return { a: false, b: false, c: false, d: false, e: false, f: false, g: false };
    default: {
      const _never: never = bg;
      return _never;
    }
  }
}

// grainOf() elige el grano (o nada) según el fondo.
function grainOf(bg: BgKey): 'heavy' | 'light' | false {
  switch (bg) {
    case 'manchas':
    case 'horizonte':
      return 'heavy';
    case 'liso':
    case 'degradado':
    case 'tinta':
      return 'light';
    case 'aurora':
    case 'reticula':
      return false;
    default: {
      const _never: never = bg;
      return _never;
    }
  }
}

// rootOf() aplica el fondo sólido / degradado / efectos de horizonte y retícula.
function rootOf(bg: BgKey) {
  switch (bg) {
    case 'liso':
      return st.bgLiso;
    case 'degradado':
      return st.bgDegradado;
    case 'tinta':
      return st.bgTinta;
    case 'reticula':
      return st.bgReticula;
    case 'horizonte':
      return st.horizonte;
    case 'aurora':
    case 'manchas':
      return false;
    default: {
      const _never: never = bg;
      return _never;
    }
  }
}

// Background() pinta las capas .fx. Se oculta en la bienvenida (antes body.brand).
export default function Background() {
  const route = useUI((u) => u.route);
  const raw = useS((s) => s.bg);
  const bg = bgKey(raw);
  const hide = route === 'bienvenida';
  const orbs = orbsOf(bg);
  const grain = grainOf(bg);
  return (
    <>
      <div {...stylex.props(st.fx, rootOf(bg), hide && st.hide)} aria-hidden="true">
        <i {...stylex.props(st.orb, st.a, orbs.a && st.show)} />
        <i {...stylex.props(st.orb, st.b, orbs.b && st.show)} />
        <i {...stylex.props(st.orb, st.c, orbs.c && st.show)} />
        <i {...stylex.props(st.orb, st.d, orbs.d && st.show)} />
        <i {...stylex.props(st.orb, orbs.e === 'aurora' && st.eAurora, orbs.e === 'soft' && st.eSoft, orbs.e && st.show)} />
        <i {...stylex.props(st.orb, st.f, orbs.f && st.show)} />
        <i {...stylex.props(st.orb, st.g, orbs.g && st.show)} />
        {bg === 'manchas' ? <BgManchas /> : null}
        {grain === 'heavy' ? <div {...stylex.props(st.grainHeavy)} /> : null}
        {grain === 'light' ? <div {...stylex.props(st.grainLight)} /> : null}
      </div>
      {/* Zigzag del fondo 'Tinta', fuera de la capa fija y DESPUÉS de ella
          (si va antes, el fondo de la capa .fx lo tapa). Ver st.tinta. */}
      {bg === 'tinta' && !hide ? (
        <div {...stylex.props(st.tinta)} aria-hidden="true">
          <BgTinta />
        </div>
      ) : null}
    </>
  );
}
