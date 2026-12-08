'use client';
import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { I } from '@/lib/icons';
import { go, type EntryRoute } from '@/lib/routes';
import { ui } from '@/styles/ui';
import { ico } from './ico';
import { st } from './entry.styles';

type FormSideProps = {
  backTo?: EntryRoute;
  // compacto: Login y Registro en celular. El volver va arriba junto al logo (BrandSide),
  // así que acá se esconde en celular.
  compacto?: boolean;
  children: ReactNode;
};

// FormSide() es el lado derecho de las pantallas divididas (formulario + volver).
export default function FormSide({ backTo, compacto, children }: FormSideProps) {
  return (
    <div {...stylex.props(st.formside, compacto && st.formsideCompacto)}>
      {backTo ? (
        <button
          type="button"
          {...stylex.props(ui.glass, ui.ib, st.back, compacto && st.backEscritorio)}
          onClick={() => go(backTo)}
          aria-label="Volver"
        >
          {ico(I.back, ui.ibIcon)}
        </button>
      ) : null}
      <div {...stylex.props(st.inner, compacto && st.innerCompacto)}>{children}</div>
    </div>
  );
}
