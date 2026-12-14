// Puntos de quiebre del diseño responsive (los mismos de css/ de la versión sin React: responsive.css).
// Uso en StyleX: padding: { default: '24px', [MQ.phone]: '16px' }
import * as stylex from '@stylexjs/stylex';

export const MQ = stylex.defineConsts({
  wide: '@media (max-width: 1180px)',
  tablet: '@media (max-width: 1020px)',
  phone: '@media (max-width: 860px)',
  // Mobile-first (landing): estilos de celular por defecto y esto suma lo de escritorio.
  desk: '@media (min-width: 861px)',
  // Quien pidió menos movimiento en su sistema: sin animaciones de scroll ni trazos animados.
  motion: '@media (prefers-reduced-motion: reduce)',
});
