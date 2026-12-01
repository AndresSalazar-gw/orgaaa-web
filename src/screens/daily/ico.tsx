import { cloneElement, type ReactElement } from 'react';
import * as stylex from '@stylexjs/stylex';

// ico() clona un SVG de I.* y le pone estilos StyleX (los íconos no traen className).
export function ico(
  el: ReactElement,
  ...styles: Array<stylex.StyleXStyles | false | null | undefined>
): ReactElement {
  return cloneElement(el, stylex.props(...styles));
}
