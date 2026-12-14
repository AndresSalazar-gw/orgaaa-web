/* =========================================================
   ORGAAA · POST /api/whatsapp/vincular (con sesión de Clerk)
   Genera un código ORGA-XXXX (vence en 15 min) para mandarle a Orga por WhatsApp.
   Devuelve el código, el número de Orga y el link wa.me con el código precargado.
   ========================================================= */
import { currentUser } from '@clerk/nextjs/server';
import { getDb } from '@/server/db/client';
import { errorDe, json } from '@/server/http';
import { obtenerMe } from '@/server/users/me';
import { meRepoDrizzle } from '@/server/users/me-repo';
import { enlaceWa, NUMERO_ORGA, secretoCodigos, unionSandbox } from '@/server/whatsapp/config';
import { whatsappRepoDrizzle } from '@/server/whatsapp/repo';
import { crearCodigoVinculo } from '@/server/whatsapp/servicio';
import { exigirAcceso } from '@/server/sesion';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  // Sin sesión 401; con sesión pero fuera de la lista de acceso, 403.
  const acceso = await exigirAcceso();
  if (acceso instanceof Response) return acceso;
  const { userId } = acceso;
  const secreto = secretoCodigos();
  if (!secreto) return json({ error: 'WhatsApp no está configurado en el servidor.' }, 503);
  try {
    const db = getDb();
    // El vínculo cuelga del usuario: se asegura de que exista en la base (la primera vez lo crea).
    await obtenerMe(meRepoDrizzle(db), userId, async () => {
      const u = await currentUser();
      return { id: userId, email: u?.primaryEmailAddress?.emailAddress ?? '', name: u?.firstName ?? u?.fullName ?? '' };
    });
    const { codigo, venceEn } = await crearCodigoVinculo(whatsappRepoDrizzle(db), userId, secreto, new Date());
    const union = unionSandbox();
    return json({
      codigo,
      venceEn: venceEn.toISOString(),
      numero: NUMERO_ORGA,
      enlace: enlaceWa(codigo),
      // Sandbox de Twilio: la primera vez hay que mandar "join …" antes del código.
      union: union ? { texto: union, enlace: enlaceWa(union) } : null,
    });
  } catch (e) {
    return errorDe('POST /api/whatsapp/vincular', e);
  }
}
