/* =========================================================
   ORGAAA · GET /api/acceso (con sesión de Clerk)
   La app lo pregunta apenas Clerk confirma la sesión: ¿este correo puede entrar?
   { permitido: true } → sigue a la app. { permitido: false } → pantalla "Todavía estás en lista de espera".
   ========================================================= */
import { auth } from '@clerk/nextjs/server';
import { json } from '@/server/http';
import { tieneAcceso } from '@/server/sesion';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const { userId } = await auth();
  if (!userId) return json({ error: 'Iniciá sesión.' }, 401);
  return json({ permitido: await tieneAcceso(userId) });
}
