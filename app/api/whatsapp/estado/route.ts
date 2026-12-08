/* =========================================================
   ORGAAA · GET /api/whatsapp/estado (con sesión de Clerk)
   ¿La persona tiene su WhatsApp vinculado? Solo devuelve los últimos 4 dígitos del número.
   ========================================================= */
import { auth } from '@clerk/nextjs/server';
import { getDb } from '@/server/db/client';
import { errorDe, json } from '@/server/http';
import { NUMERO_ORGA } from '@/server/whatsapp/config';
import { whatsappRepoDrizzle } from '@/server/whatsapp/repo';
import { estadoVinculo } from '@/server/whatsapp/servicio';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return json({ error: 'Iniciá sesión.' }, 401);
  try {
    const estado = await estadoVinculo(whatsappRepoDrizzle(getDb()), userId, new Date());
    return json({ ...estado, numero: NUMERO_ORGA });
  } catch (e) {
    return errorDe('GET /api/whatsapp/estado', e);
  }
}
