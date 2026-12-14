/* =========================================================
   ORGAAA · WHATSAPP · DESCARGAR AUDIOS Y FOTOS DE TWILIO
   Twilio guarda los adjuntos en api.twilio.com y pide autenticación básica (Account SID + Auth Token).
   El Account SID viene en el mismo webhook (AccountSid), que ya validamos con la firma.
   Solo se aceptan URLs de api.twilio.com (nada de ir a buscar a otro lado) y hasta 10 MB.
   Sin dependencias de Next.js.
   ========================================================= */
import { MAX_BYTES_MEDIO } from '../ia/config';
import { DescargaError, type Descargar } from './adjuntos';

const TIEMPO_MS = 15_000;

export function descargarDeTwilio(token: string): Descargar {
  return async (medio, raw) => {
    let url: URL;
    try {
      url = new URL(medio.url);
    } catch {
      throw new DescargaError('URL inválida');
    }
    if (url.protocol !== 'https:' || url.hostname !== 'api.twilio.com') throw new DescargaError('URL fuera de Twilio');
    const sid = raw.AccountSid;
    if (!sid || !token) throw new DescargaError('Faltan credenciales');

    // Twilio responde con una redirección a su almacenamiento; fetch la sigue (y no reenvía la clave a otro dominio).
    const r = await fetch(url, {
      headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64') },
      signal: AbortSignal.timeout(TIEMPO_MS),
    }).catch(() => null);
    if (!r || !r.ok) throw new DescargaError('No se pudo descargar');
    if (Number(r.headers.get('content-length') || 0) > MAX_BYTES_MEDIO) throw new DescargaError('Archivo muy grande');
    const datos = new Uint8Array(await r.arrayBuffer());
    if (datos.byteLength > MAX_BYTES_MEDIO) throw new DescargaError('Archivo muy grande');
    if (!datos.byteLength) throw new DescargaError('Archivo vacío');
    return datos;
  };
}
