/* =========================================================
   ORGAAA · IA · ARMAR LO REAL Y PROCESAR (lo llama el webhook dentro de after())
   Junta la base (Neon), el motor (OpenAI o nada si está apagado) y la descarga de Twilio.
   Nunca tira errores: todo lo que falle queda anotado en el mensaje y en el registro (sin contenido).
   ========================================================= */
import { getDb } from '../db/client';
import { tokenTwilio } from '../whatsapp/config';
import { descargarDeTwilio } from '../whatsapp/medios';
import { iaActiva, limiteDiario } from './config';
import { motorOpenAI } from './openai';
import { iaRepoDrizzle } from './repo';
import { procesarConIA } from './servicio';

export async function procesarMensajesConIA(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const deps = {
    repo: iaRepoDrizzle(getDb()),
    motor: iaActiva() ? motorOpenAI() : null,
    descargar: descargarDeTwilio(tokenTwilio() ?? ''),
    limiteDiario: limiteDiario(),
  };
  await Promise.all(
    ids.map(async (id) => {
      try {
        const r = await procesarConIA(deps, id, new Date());
        // Al registro solo va el resultado, nunca el texto ni el número.
        console.info('Orga IA:', r);
      } catch (e) {
        console.error('Orga IA:', e instanceof Error ? e.name + ': ' + e.message : e);
      }
    }),
  );
}
