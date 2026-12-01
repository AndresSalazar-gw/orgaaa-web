import { cloneElement, type ReactElement } from 'react';
import * as stylex from '@stylexjs/stylex';

// ico() le pone estilos StyleX a un SVG de I (sin className string).
export function ico(
  el: ReactElement,
  ...styles: Array<stylex.StyleXStyles | false | null | undefined>
): ReactElement {
  return cloneElement(el, stylex.props(...styles));
}
