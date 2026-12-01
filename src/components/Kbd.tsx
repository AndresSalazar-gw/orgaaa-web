import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { colors, fonts } from '@/styles/tokens.stylex';

type KbdProps = {
  children: ReactNode;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // kbd — atajo de teclado (⌘K en Hey Orga)
  root: {
    fontFamily: fonts.sans,
    fontSize: '11px',
    padding: '2px 6px',
    borderRadius: '6px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    color: colors.mu,
  },
});

// Tecla / atajo, con el mismo look que <kbd> en la versión sin React.
export default function Kbd({ children, xstyle }: KbdProps) {
  return <kbd {...stylex.props(st.root, xstyle)}>{children}</kbd>;
}
