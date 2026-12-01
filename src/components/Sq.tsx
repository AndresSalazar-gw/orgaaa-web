import * as stylex from '@stylexjs/stylex';
import { SRC } from '@/lib/data';
import type { SrcKey } from '@/state/types';

type SqSize = 'xs';

type SqProps = {
  k: SrcKey;
  size?: SqSize;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // .sq — cuadrito de una app (WA, SL, GC…)
  root: {
    width: '34px',
    height: '34px',
    borderRadius: '11px',
    display: 'grid',
    placeItems: 'center',
    color: '#fff',
    fontSize: '10px',
    fontWeight: 700,
    flex: 'none',
  },
  // .sq.xs
  xs: {
    width: '22px',
    height: '22px',
    borderRadius: '7px',
    fontSize: '8px',
  },
  bg: (c: string) => ({ backgroundColor: c }),
});

// Elige el estilo de tamaño. undefined = 34px (como .sq suelto).
function sizeStyle(size: SqSize | undefined) {
  switch (size) {
    case 'xs':
      return st.xs;
    case undefined:
      return false;
    default: {
      const _never: never = size;
      return _never;
    }
  }
}

// sq() dibuja el cuadrito de una app (WA, SL, GC...) con su color.
export default function Sq({ k, size, xstyle }: SqProps) {
  const src = SRC[k];
  return (
    <span {...stylex.props(st.root, sizeStyle(size), st.bg(src.color), xstyle)}>{src.short}</span>
  );
}
