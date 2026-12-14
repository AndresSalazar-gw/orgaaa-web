/* =========================================================
   ORGAAA · WHATSAPP · ADJUNTOS (audios, fotos, stickers…)
   Funciones puras para leer los adjuntos que manda Twilio (MediaUrl0, MediaContentType0…).
   Las usan el webhook (para saber qué tipo de mensaje es) y la IA (para procesarlos).
   Sin dependencias.
   ========================================================= */

export type Medio = { url: string; tipo: string };

// Baja un adjunto (real: descargarDeTwilio en medios.ts; en los tests, uno simulado).
export type Descargar = (m: Medio, raw: Record<string, string>) => Promise<Uint8Array>;

// Error al bajar un audio o foto.
/** codigo: corto y sin datos del mensaje, se guarda en ai_error como "descarga:<codigo>" (ej. "401:20003", "timeout"). */
export class DescargaError extends Error {
  constructor(
    mensaje: string,
    readonly codigo: string = 'error',
  ) {
    super(mensaje);
    this.name = 'DescargaError';
  }
}

// mediosDe() lee los adjuntos del webhook.
export function mediosDe(raw: Record<string, string>): Medio[] {
  const n = Math.min(Number(raw.NumMedia) || 0, 10);
  const out: Medio[] = [];
  for (let i = 0; i < n; i++) {
    const url = raw[`MediaUrl${i}`];
    if (url) out.push({ url, tipo: (raw[`MediaContentType${i}`] || '').toLowerCase().split(';')[0].trim() });
  }
  return out;
}

// Los stickers de WhatsApp llegan como image/webp: no se mandan a la IA (no traen pedidos y cuestan).
export const esAudio = (tipo: string) => tipo.startsWith('audio/');
export const esFoto = (tipo: string) => tipo.startsWith('image/') && tipo !== 'image/webp';
export const esSticker = (tipo: string) => tipo === 'image/webp';

// tipoDeMensaje() = qué se guarda en inbound_messages.kind.
export function tipoDeMensaje(raw: Record<string, string>): 'text' | 'audio' | 'image' | 'other' {
  const m = mediosDe(raw);
  if (!m.length) return 'text';
  if (m.some((x) => esAudio(x.tipo))) return 'audio';
  if (m.some((x) => x.tipo.startsWith('image/'))) return 'image';
  return 'other';
}
