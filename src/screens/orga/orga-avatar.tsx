import { cloneElement, type ReactElement } from 'react';
import * as stylex from '@stylexjs/stylex';
import { I } from '@/lib/icons';
import { st } from './orga.styles';

// OrgaAvatar() es la "foto de perfil" de Orga en el chat: el garabato naranja sobre un círculo oscuro.
// (Antes era una esfera naranja.) grande = 40px del encabezado; si no, 30px al lado de cada mensaje.
export default function OrgaAvatar({ grande = false }: { grande?: boolean }) {
  // cloneElement: le pasamos al <svg> del garabato su tamaño (StyleX no puede estilar hijos desde el padre).
  const garabato = cloneElement(I.garabato as ReactElement<{ className?: string; style?: object }>, {
    ...stylex.props(st.corbIcon, grande && st.corbIconSm),
  });
  return (
    <span {...stylex.props(st.corb, grande && st.corbSm)} aria-hidden="true">
      {garabato}
    </span>
  );
}
