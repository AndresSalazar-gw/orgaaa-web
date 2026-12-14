/* =========================================================
   ORGAAA · GET /api/estado (con sesión de Clerk)
   Todo lo que la app necesita para dibujar una cuenta real: perfil, preferencias, workspaces y
   tareas (abiertas, pasadas a mañana y las cerradas de los últimos días), más "hoy" en su zona.
   La primera vez crea al usuario con La U, Trabajo y Personal.
   La lógica vive en src/server (sin Next.js): acá solo está el "enchufe" HTTP.
   ========================================================= */
import { getDb } from '@/server/db/client';
import { errorDe, json } from '@/server/http';
import { crearLimitador } from '@/server/limite';
import { exigirAcceso, identidadDe } from '@/server/sesion';
import { tareasRepoDrizzle } from '@/server/tareas/repo';
import { armarEstado, DIAS_CERRADAS } from '@/server/tareas/servicio';
import { obtenerMe } from '@/server/users/me';
import { meRepoDrizzle } from '@/server/users/me-repo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// La app relee cada 30 s y al volver a la pestaña: 60 por minuto deja margen de sobra.
const limite = crearLimitador({ max: 60, ventanaMs: 60_000 });

export async function GET() {
  // Sin sesión 401; con sesión pero fuera de la lista de acceso, 403.
  const acceso = await exigirAcceso();
  if (acceso instanceof Response) return acceso;
  const { userId } = acceso;
  if (!limite.permitir(userId)) return json({ error: 'Vas muy rápido. Esperá un minuto.' }, 429);
  try {
    const db = getDb();
    const ahora = new Date();
    const { me } = await obtenerMe(meRepoDrizzle(db), userId, identidadDe(userId));
    const filas = await tareasRepoDrizzle(db).listarTareas(userId, new Date(ahora.getTime() - DIAS_CERRADAS * 86_400_000));
    return json(armarEstado(me, filas, ahora));
  } catch (e) {
    return errorDe('GET /api/estado', e);
  }
}
