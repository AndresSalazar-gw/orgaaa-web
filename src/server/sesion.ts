/* =========================================================
   ORGAAA · SESIÓN EN LAS RUTAS (este archivo SÍ depende de Clerk/Next)
   identidadDe() le pregunta a Clerk el nombre y el correo, solo cuando el usuario es nuevo en la base.
   correoVerificado() devuelve el correo principal de la sesión, solo si Clerk lo verificó.
   exigirAcceso() deja pasar solo a quien está en ORGA_CORREOS_PERMITIDOS (acceso cerrado).
   ========================================================= */
import { auth, currentUser } from '@clerk/nextjs/server';
import { correoPermitido } from './acceso';
import { json } from './http';
import type { Identidad } from './users/me';

export function identidadDe(userId: string) {
  return async (): Promise<Identidad> => {
    const u = await currentUser();
    return { id: userId, email: u?.primaryEmailAddress?.emailAddress ?? '', name: u?.firstName ?? u?.fullName ?? '' };
  };
}

// correoVerificado() = correo principal verificado de quien tiene la sesión (null si no hay o no está verificado).
export async function correoVerificado(): Promise<string | null> {
  const u = await currentUser();
  const p = u?.primaryEmailAddress;
  if (!p || p.verification?.status !== 'verified') return null;
  return p.emailAddress;
}

/* ---------- acceso cerrado ---------- */
// Recuerda por 5 min si un userId puede entrar: la app relee /api/estado cada 30 s y así no
// le preguntamos a Clerk cada vez. (En memoria, por instancia; cambiar la env implica redeploy.)
const VIGENCIA_ACCESO_MS = 5 * 60_000;
const accesos = new Map<string, { ok: boolean; hasta: number }>();

// tieneAcceso() dice si el usuario con sesión está en ORGA_CORREOS_PERMITIDOS (u ORGA_ADMINS).
export async function tieneAcceso(userId: string, ahora = Date.now()): Promise<boolean> {
  const c = accesos.get(userId);
  if (c && c.hasta > ahora) return c.ok;
  const ok = correoPermitido(await correoVerificado());
  if (accesos.size > 5_000) accesos.clear();
  accesos.set(userId, { ok, hasta: ahora + VIGENCIA_ACCESO_MS });
  return ok;
}

// exigirAcceso() es la puerta de las rutas con sesión: sin sesión 401, sin permiso 403.
// Uso: const a = await exigirAcceso(); if (a instanceof Response) return a; const { userId } = a;
export async function exigirAcceso(): Promise<{ userId: string } | Response> {
  const { userId } = await auth();
  if (!userId) return json({ error: 'Iniciá sesión.' }, 401);
  if (!(await tieneAcceso(userId))) return json({ error: 'Todavía estás en lista de espera.', espera: true }, 403);
  return { userId };
}
