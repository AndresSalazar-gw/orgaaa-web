'use client';
import { cloneElement } from 'react';
import * as stylex from '@stylexjs/stylex';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { ui } from '@/styles/ui';
import { st } from './cuenta.styles';

// paneBack() botón de volver (solo se ve en celular).
export default function PaneBack() {
  return (
    <button
      type="button"
      {...stylex.props(ui.ib, ui.glass, st.back)}
      onClick={() => go('cuenta-menu')}
      aria-label="Volver"
    >
      {cloneElement(I.back, stylex.props(ui.ibIcon))}
    </button>
  );
}
