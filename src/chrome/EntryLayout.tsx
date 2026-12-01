'use client';
import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';

const st = stylex.create({
  // .entry — envoltorio de bienvenida / login / intro (antes <div class="entry">).
  entry: {
    position: 'relative',
    zIndex: 1,
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
  },
});

// EntryLayout() envuelve las pantallas de entrada con el contenedor .entry.
export default function EntryLayout({ children }: { children: ReactNode }) {
  return <div {...stylex.props(st.entry)}>{children}</div>;
}
