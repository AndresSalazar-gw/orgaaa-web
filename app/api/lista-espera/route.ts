/* =========================================================
   ORGAAA · POST /api/lista-espera (pública, sin sesión)
   La landing anota a la persona y le responde "Sos el #N".
   - Validación con zod (src/server/lista-espera/servicio.ts).
   - Si el correo ya estaba: responde ok con su posición de siempre (sin error).
   - Trampa para bots (campo escondido "sitioWeb"): se responde ok pero no se guarda.
   - Límite por IP (en memoria, por instancia): frena scripts sin trabar a un evento entero con el mismo WiFi.
   ========================================================= */
import { getDb } from '@/server/db/client';
import { errorDe, ipDe, json } from '@/server/http';
import { crearLimitador } from '@/server/limite';
import { listaEsperaRepoDrizzle } from '@/server/lista-espera/repo';
import { anotar, leerAnotacion } from '@/server/lista-espera/servicio';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 20 intentos por minuto por IP: en el evento mucha gente puede compartir la misma IP.
const limite = crearLimitador({ max: 20, ventanaMs: 60_000 });
// Tope del cuerpo: el formulario manda muy poco.
const MAX_BYTES = 4_000;

export async function POST(req: Request) {
  if (!limite.permitir(ipDe(req))) return json({ error: 'Muchos intentos seguidos. Esperá un minuto.' }, 429);
  let cuerpo: unknown;
  try {
    const crudo = await req.text();
    if (crudo.length > MAX_BYTES) return json({ error: 'El pedido es muy grande.' }, 413);
    cuerpo = JSON.parse(crudo);
  } catch {
    return json({ error: 'El pedido no tiene un formato válido.' }, 400);
  }
  const r = leerAnotacion(cuerpo);
  if ('error' in r) return json(r, 400);
  // Bot: parece que salió bien, pero no se guarda nada.
  if (r.esBot) return json({ ok: true, posicion: null, yaEstaba: false });
  try {
    const { posicion, yaEstaba } = await anotar(listaEsperaRepoDrizzle(getDb()), r.fila);
    return json({ ok: true, posicion, yaEstaba });
  } catch (e) {
    return errorDe('POST /api/lista-espera', e);
  }
}
