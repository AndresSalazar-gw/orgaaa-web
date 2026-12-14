/* =========================================================
   ORGAAA · SESIÓN EN LAS RUTAS (este archivo SÍ depende de Clerk/Next)
   identidadDe() le pregunta a Clerk el nombre y el correo, solo cuando el usuario es nuevo en la base.
   correoVerificado() devuelve el correo principal de la sesión, solo si Clerk lo verificó.
   ========================================================= */
import { currentUser } from '@clerk/nextjs/server';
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
