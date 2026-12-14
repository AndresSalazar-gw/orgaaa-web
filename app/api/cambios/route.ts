/* =========================================================
   ORGAAA · POST /api/cambios (con sesión de Clerk)
   Recibe un lote de operaciones de la app ({ ops: [...] }, hasta 50) y las guarda en la base,
   cada acción de tarea con su fila en task_events. Reintentar el mismo lote es seguro.
   Responde { resultados: [{ opId, estado, existente? }] }.
   ========================================================= */
import { getDb } from '@/server/db/client';
import { errorDe, json } from '@/server/http';
import { crearLimitador } from '@/server/limite';
import { exigirAcceso, identidadDe } from '@/server/sesion';
import { MAX_OPS_POR_PEDIDO } from '@/server/tareas/contrato';
import { tareasRepoDrizzle } from '@/server/tareas/repo';
import { aplicarCambios, UsuarioSinCrearError } from '@/server/tareas/servicio';
import { obtenerMe } from '@/server/users/me';
import { meRepoDrizzle } from '@/server/users/me-repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Un lote por acción (y los reintentos): 120 por minuto alcanza para usarla rápido sin abrir la puerta a abusos.
const limite = crearLimitador({ max: 120, ventanaMs: 60_000 });

export async function POST(req: Request) {
  // Sin sesión 401; con sesión pero fuera de la lista de acceso, 403.
  const acceso = await exigirAcceso();
  if (acceso instanceof Response) return acceso;
  const { userId } = acceso;
  if (!limite.permitir(userId)) return json({ error: 'Vas muy rápido. Esperá un minuto.' }, 429);

  const body = (await req.json().catch(() => null)) as { ops?: unknown } | null;
  const ops = body?.ops;
  if (!Array.isArray(ops) || ops.length === 0 || ops.length > MAX_OPS_POR_PEDIDO)
    return json({ error: `Mandá entre 1 y ${MAX_OPS_POR_PEDIDO} cambios.` }, 400);

  try {
    const db = getDb();
    const repo = tareasRepoDrizzle(db);
    try {
      return json({ resultados: await aplicarCambios(repo, userId, ops, new Date()) });
    } catch (e) {
      if (!(e instanceof UsuarioSinCrearError)) throw e;
      // Primera vez en la base: se crea (con sus workspaces) y se vuelve a intentar.
      await obtenerMe(meRepoDrizzle(db), userId, identidadDe(userId));
      return json({ resultados: await aplicarCambios(repo, userId, ops, new Date()) });
    }
  } catch (e) {
    return errorDe('POST /api/cambios', e);
  }
}
