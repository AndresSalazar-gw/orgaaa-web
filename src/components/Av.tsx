import * as stylex from '@stylexjs/stylex';
import { avc } from '@/lib/core';

type AvProps = {
  name: string;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // .av — circulito con la inicial
  root: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    fontSize: '12px',
    fontWeight: 700,
    color: '#111',
    flex: 'none',
  },
  bg: (c: string) => ({ backgroundColor: c }),
});

// Avatar con la inicial del nombre y un color estable (hash del nombre).
export default function Av({ name, xstyle }: AvProps) {
  return (
    <span {...stylex.props(st.root, st.bg(avc(name)), xstyle)}>{name.charAt(0)}</span>
  );
}
