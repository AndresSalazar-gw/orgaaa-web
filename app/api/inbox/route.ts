/* =========================================================
   ORGAAA · GET /api/inbox (con sesión de Clerk)
   Los mensajes que entraron por WhatsApp (los más nuevos primero), para "Te escribieron".
   ========================================================= */
import { auth } from '@clerk/nextjs/server';
import { getDb } from '@/server/db/client';
import { errorDe, json } from '@/server/http';
import { whatsappRepoDrizzle } from '@/server/whatsapp/repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return json({ error: 'Iniciá sesión.' }, 401);
  try {
    const filas = await whatsappRepoDrizzle(getDb()).listarEntrantes(userId, 30);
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
      })),
    });
  } catch (e) {
    return errorDe('GET /api/inbox', e);
  }
}
