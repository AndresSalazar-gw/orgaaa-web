/* =========================================================
   ORGAAA · WHATSAPP · CÓDIGO DE VINCULACIÓN (ORGA-XXXX)
   - Se genera en la app y vence a los 15 minutos.
   - Se guarda cifrado con HMAC-SHA256 y una clave secreta del servidor: aunque alguien viera la
     base, no podría sacar el código (son pocas combinaciones, por eso no alcanza un hash simple).
   - Letras y números sin los que se confunden (sin 0/O, 1/I/L).
   ========================================================= */
import { createHmac, randomInt } from 'node:crypto';

export const VIGENCIA_CODIGO_MS = 15 * 60 * 1000;
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// Encuentra "ORGA-XXXX" en cualquier parte del texto (también "orga xxxx" o "ORGA–XXXX").
const PATRON = /\bORGA[\s\-–—]?([A-Z0-9]{4})\b/i;

// generarCodigo() crea un código nuevo al azar, por ejemplo "ORGA-7KQM".
export function generarCodigo(): string {
  let c = '';
  for (let i = 0; i < 4; i++) c += ALFABETO[randomInt(ALFABETO.length)];
  return 'ORGA-' + c;
}

// codigoEn() busca un código en un mensaje y lo devuelve normalizado ("ORGA-7KQM"), o null.
export function codigoEn(texto: string): string | null {
  const m = PATRON.exec(texto);
  return m ? 'ORGA-' + m[1].toUpperCase() : null;
}

// hashCodigo() cifra el código con la clave secreta (siempre el mismo resultado para el mismo código).
export function hashCodigo(codigo: string, secreto: string): string {
  return createHmac('sha256', secreto).update(codigo.toUpperCase()).digest('hex');
}
