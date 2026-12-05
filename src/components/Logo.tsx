import * as stylex from '@stylexjs/stylex';
import { fonts } from '@/styles/tokens.stylex';

// Tamaños que existen como clase o restyle de .logo en la versión sin React CSS.
export type LogoSize = 'huge' | 'brand';

type LogoProps = {
  size?: LogoSize;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // .logo — ORG en negro/heredado (900) + AAA delgada (500)
  root: {
    fontFamily: fonts.cond,
    // Tamaño óptico 72 = el corte "Display" angosto de la versión vieja.
    fontVariationSettings: fonts.condVariation,
    textTransform: 'uppercase',
    lineHeight: 0.82,
    whiteSpace: 'nowrap',
    letterSpacing: 0,
  },
  b: {
    fontWeight: 900,
  },
  aaa: {
    // 420 en la "Big Shoulders" nueva = el 500 de la vieja "Big Shoulders Display"
    // (medido: mismo ancho de "AAA", 277 px vs 278 px). Los pesos cambiaron de escala.
    fontWeight: 420,
  },
  // .welcome .logo.huge
  huge: {
    fontSize: 'clamp(110px, 18vw, 260px)',
    position: 'relative',
    zIndex: 1,
  },
  // .brandside .logo y .side .brand (30px). Color naranja/negro: xstyle de la pantalla.
  brand: {
    fontSize: '30px',
    position: 'relative',
  },
});

// Elige el estilo de tamaño. undefined = hereda font-size del padre (como .logo suelto).
function sizeStyle(size: LogoSize | undefined) {
  switch (size) {
    case 'huge':
      return st.huge;
    case 'brand':
      return st.brand;
    case undefined:
      return false;
    default: {
      const _never: never = size;
      return _never;
    }
  }
}

// Logo ORGAAA hecho con texto: ORG en negrita (900) + AAA delgada (500).
export default function Logo({ size, xstyle }: LogoProps) {
  return (
    <span {...stylex.props(st.root, sizeStyle(size), xstyle)}>
      <b {...stylex.props(st.b)}>ORG</b>
      <span {...stylex.props(st.aaa)}>AAA</span>
    </span>
  );
}
