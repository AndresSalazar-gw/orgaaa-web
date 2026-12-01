// Doble de StyleX para las pruebas: create() devuelve los estilos tal cual y props() no agrega clases.
const passthrough = <T,>(x: T) => x;
export const create = passthrough;
export const props = (..._s: unknown[]) => ({});
export const attrs = (..._s: unknown[]) => ({});
export const keyframes = (_k: unknown) => 'kf';
export const positionTry = (_k: unknown) => 'pt';
export const viewTransitionClass = (_k: unknown) => 'vt';
export const defineVars = <T extends Record<string, unknown>>(v: T) =>
  Object.fromEntries(Object.keys(v).map((k) => [k, `var(--${k})`])) as { [K in keyof T]: string };
export const defineConsts = passthrough;
export const createTheme = (_a: unknown, _b: unknown) => ({});
export const firstThatWorks = (...v: unknown[]) => v[0];
export const defaultMarker = () => ({});
export const defineMarker = () => ({});
export const when = {
  ancestor: (s: string) => `:a${s}`,
  descendant: (s: string) => `:d${s}`,
  siblingBefore: (s: string) => `:sb${s}`,
  siblingAfter: (s: string) => `:sa${s}`,
  anySibling: (s: string) => `:as${s}`,
};
export type StyleXStyles<_T = unknown> = unknown;
export type StaticStyles<_T = unknown> = unknown;
export default { create, props, attrs, keyframes, defineVars, defineConsts, createTheme, firstThatWorks, defaultMarker, defineMarker, when };
