/* =========================================================
   ORGAAA · GET /api/inbox (con sesión de Clerk)
   Los mensajes que entraron por WhatsApp (los más nuevos primero), para "Te escribieron".
   Cada uno dice si Orga todavía lo está leyendo y qué tarea salió (la creó la IA o "→ tarea").
   ========================================================= */
import { getDb } from '@/server/db/client';
import { errorDe, json } from '@/server/http';
import { leyendo } from '@/server/ia/estado';
import { whatsappRepoDrizzle } from '@/server/whatsapp/repo';
import { exigirAcceso } from '@/server/sesion';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  // Sin sesión 401; con sesión pero fuera de la lista de acceso, 403.
  const acceso = await exigirAcceso();
  if (acceso instanceof Response) return acceso;
  const { userId } = acceso;
  try {
    const filas = await whatsappRepoDrizzle(getDb()).listarEntrantes(userId, 30);
    const ahora = new Date();
    return json({
      mensajes: filas.map((m) => ({
        id: m.id,
        src: m.source,
        from: m.fromName || 'Vos',
        chat: m.chatName || 'WhatsApp',
        gist: m.gist || m.body || '',
        recibidoEn: m.receivedAt.toISOString(),
        estado: m.status,
        // Tarea que ya salió de este mensaje (en cualquier dispositivo): así no se duplica.
        taskId: m.taskId,
        // true mientras Orga lo está leyendo con IA (en "Te escribieron": "Orga está leyendo…").
        leyendo: leyendo(m, ahora),
      })),
    });
  } catch (e) {
    return errorDe('GET /api/inbox', e);
  }
}
