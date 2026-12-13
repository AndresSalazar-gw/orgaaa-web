/* =========================================================
   ORGAAA · IDS DETERMINÍSTICOS
   uuidDe(texto) siempre da el MISMO UUID para el mismo texto. Sirve para que un reintento (o dos
   dispositivos a la vez) no dupliquen filas: si la fila ya existe con ese id, el insert no hace nada.
   No depende de Next.js (solo de node:crypto).
   ========================================================= */
import { createHash } from 'node:crypto';

export function uuidDe(texto: string): string {
  const h = createHash('sha256').update(texto).digest('hex');
  // Formato de UUID (versión 5 "a mano": basado en un hash).
  const v = ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${v}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}
