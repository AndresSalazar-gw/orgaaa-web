/* =========================================================
   ORGAAA · WHATSAPP · PROVEEDOR TWILIO (Sandbox hoy, número propio después)
   - Firma: Twilio manda X-Twilio-Signature = base64(HMAC-SHA1(token, URL + parámetros ordenados)).
     Lo calculamos igual con el Auth Token y comparamos en tiempo constante.
     https://www.twilio.com/docs/usage/webhooks/webhooks-security
   - Mensaje: llega como formulario (application/x-www-form-urlencoded) con From, Body, MessageSid…
   - Respuesta: TwiML vacío (<Response/>): Orga no contesta por WhatsApp.
   Sin dependencias de Next.js ni del SDK de Twilio (solo crypto de Node).
   ========================================================= */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { numeroE164, type MensajeEntrante, type PedidoWebhook, type ProveedorWhatsApp } from './proveedor';

// parametrosDe() lee el cuerpo del formulario como pares clave → valor.
export function parametrosDe(cuerpo: string): Record<string, string> {
  const p: Record<string, string> = {};
  for (const [k, v] of new URLSearchParams(cuerpo)) p[k] = v;
  return p;
}

// firmaTwilio() calcula la firma que Twilio pondría para esa URL y esos parámetros.
export function firmaTwilio(token: string, url: string, params: Record<string, string>): string {
  const datos = Object.keys(params)
    .sort()
    .reduce((acc, k) => acc + k + params[k], url);
  return createHmac('sha1', token).update(Buffer.from(datos, 'utf-8')).digest('base64');
}

// iguales() compara dos textos sin filtrar por el tiempo cuánto coinciden.
function iguales(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function proveedorTwilio(token: string): ProveedorWhatsApp {
  return {
    nombre: 'twilio',
    validarFirma(pedido: PedidoWebhook) {
      const recibida = pedido.encabezado('x-twilio-signature');
      if (!token || !recibida) return false;
      return iguales(firmaTwilio(token, pedido.url, parametrosDe(pedido.cuerpo)), recibida);
    },
    leerMensajes(pedido: PedidoWebhook, ahora: Date): MensajeEntrante[] {
      const p = parametrosDe(pedido.cuerpo);
      const desde = numeroE164(p.From);
      if (!p.MessageSid || !desde) return [];
      return [
        {
          proveedor: 'twilio',
          id: p.MessageSid,
          desde,
          nombre: p.ProfileName?.trim() || null,
          texto: (p.Body ?? '').trim(),
          medios: Number(p.NumMedia) || 0,
          recibidoEn: ahora,
          crudo: p,
        },
      ];
    },
    respuestaVacia() {
      return { cuerpo: '<?xml version="1.0" encoding="UTF-8"?><Response/>', tipo: 'text/xml; charset=utf-8' };
    },
  };
}
