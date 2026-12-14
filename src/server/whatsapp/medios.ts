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
      throw new DescargaError('URL inválida', 'url');
    }
    if (url.protocol !== 'https:' || url.hostname !== 'api.twilio.com') throw new DescargaError('URL fuera de Twilio', 'url');
    const sid = raw.AccountSid;
    if (!sid || !token) throw new DescargaError('Faltan credenciales', 'credenciales');

    // Twilio responde con una redirección a su almacenamiento; fetch la sigue (y no reenvía la clave a otro dominio).
    let r: Response;
    try {
      r = await fetch(url, {
        headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64') },
        signal: AbortSignal.timeout(TIEMPO_MS),
      });
    } catch (e) {
      const nombre = e instanceof Error ? e.name : '';
      throw new DescargaError('No se pudo conectar con Twilio', nombre === 'TimeoutError' || nombre === 'AbortError' ? 'timeout' : 'red');
    }
    if (!r.ok) {
      const codigo = await codigoTwilio(r);
      throw new DescargaError('Twilio rechazó la descarga', codigo ? `${r.status}:${codigo}` : String(r.status));
    }
    if (Number(r.headers.get('content-length') || 0) > MAX_BYTES_MEDIO) throw new DescargaError('Archivo muy grande', 'muy_grande');
    const datos = new Uint8Array(await r.arrayBuffer());
    if (datos.byteLength > MAX_BYTES_MEDIO) throw new DescargaError('Archivo muy grande', 'muy_grande');
    if (!datos.byteLength) throw new DescargaError('Archivo vacío', 'vacio');
    return datos;
  };
}

/** El código de error de Twilio (ej. 20003) que viene en el cuerpo, en XML o JSON. Solo números: nunca guarda el texto. */
async function codigoTwilio(r: Response): Promise<string | null> {
  const cuerpo = await r.text().catch(() => '');
  const m = cuerpo.slice(0, 4000).match(/<Code>(\d{1,6})<\/Code>|"code"\s*:\s*(\d{1,6})/);
  return m ? (m[1] ?? m[2]) : null;
}
