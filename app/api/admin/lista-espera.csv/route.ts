/* =========================================================
   ORGAAA · GET /api/admin/lista-espera.csv (solo admins)
   Baja la lista de espera completa en CSV. Solo para correos verificados que estén en ORGA_ADMINS.
   Sin sesión → 401; con sesión pero sin permiso → 403.
   ========================================================= */
import { auth } from '@clerk/nextjs/server';
import { esAdmin } from '@/server/acceso';
import { getDb } from '@/server/db/client';
import { errorDe, json } from '@/server/http';
import { listaEsperaRepoDrizzle } from '@/server/lista-espera/repo';
import { csvDeLista } from '@/server/lista-espera/servicio';
import { correoVerificado } from '@/server/sesion';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return json({ error: 'Iniciá sesión.' }, 401);
  if (!esAdmin(await correoVerificado())) return json({ error: 'No tenés permiso para ver esto.' }, 403);
  try {
    const filas = await listaEsperaRepoDrizzle(getDb()).listar();
    const dia = new Date().toISOString().slice(0, 10);
    // ﻿ (BOM) para que Excel lea bien las tildes.
    return new Response('﻿' + csvDeLista(filas), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="lista-espera-${dia}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return errorDe('GET /api/admin/lista-espera.csv', e);
  }
}
