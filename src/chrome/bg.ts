/* Fondos de prueba: chips del recorrido + qué capas dibuja .fx. */
export const BGS = [
  ['tinta', 'Tinta'],
  ['degradado', 'Degradado'],
] as const;

export type BgChip = (typeof BGS)[number][0];

// Claves que tienen CSS propio (aunque el recorrido solo ofrezca tinta/degradado).
export const BG_KEYS = ['tinta', 'degradado', 'aurora', 'manchas', 'horizonte', 'liso', 'reticula'] as const;
export type BgKey = (typeof BG_KEYS)[number];

// bgNow() es el fondo del chip: si el guardado no está en BGS, usa tinta.
export function bgNow(bg?: string): BgChip {
  return BGS.some((b) => b[0] === bg) ? (bg as BgChip) : 'tinta';
}

// bgKey() elige las capas CSS reales. Si S.bg es una clave conocida, se respeta.
export function bgKey(bg?: string): BgKey {
  return (BG_KEYS as readonly string[]).includes(bg || '') ? (bg as BgKey) : 'tinta';
}
