/* =========================================================
   ORGAAA · GET /api/me
   Devuelve el perfil, las preferencias y los workspaces del usuario con sesión (Clerk).
   La primera vez lo crea en la base con sus preferencias por defecto.
   Todavía no la usa ninguna pantalla (PR "base de datos").
   La lógica vive en src/server/users (sin Next.js): acá solo está el "enchufe" HTTP.
   ========================================================= */
import { currentUser } from '@clerk/nextjs/server';
import { getDb, SinBaseError } from '@/server/db/client';
import { obtenerMe } from '@/server/users/me';
import { meRepoDrizzle } from '@/server/users/me-repo';
import { exigirAcceso } from '@/server/sesion';

export const runtime = 'nodejs';
// Siempre datos frescos: nada de caché para el perfil de una persona.
export const dynamic = 'force-dynamic';

// json() responde JSON sin caché.
function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET() {
  // Sin sesión 401; con sesión pero fuera de la lista de acceso, 403.
  const acceso = await exigirAcceso();
  if (acceso instanceof Response) return acceso;
  const { userId } = acceso;

  try {
    const db = getDb();
    // 2) Crea el usuario si es nuevo (pidiéndole a Clerk el nombre y el correo) y lo devuelve.
    const { me, creado } = await obtenerMe(meRepoDrizzle(db), userId, async () => {
      const u = await currentUser();
      return {
        id: userId,
        email: u?.primaryEmailAddress?.emailAddress ?? '',
        name: u?.firstName ?? u?.fullName ?? '',
      };
    });
    return json({ ...me, creado });
  } catch (e) {
    if (e instanceof SinBaseError) return json({ error: 'La base de datos no está configurada.' }, 503);
    // Al registro del servidor va el tipo de error, nunca datos de conexión.
    console.error('GET /api/me:', e instanceof Error ? e.name + ': ' + e.message : e);
    return json({ error: 'No se pudieron leer tus datos. Probá otra vez.' }, 500);
  }
}
