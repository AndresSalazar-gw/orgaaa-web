/* =========================================================
   ORGAAA · SESIÓN EN LAS RUTAS (este archivo SÍ depende de Clerk/Next)
   identidadDe() le pregunta a Clerk el nombre y el correo, solo cuando el usuario es nuevo en la base.
   ========================================================= */
import { currentUser } from '@clerk/nextjs/server';
import type { Identidad } from './users/me';

export function identidadDe(userId: string) {
  return async (): Promise<Identidad> => {
    const u = await currentUser();
    return { id: userId, email: u?.primaryEmailAddress?.emailAddress ?? '', name: u?.firstName ?? u?.fullName ?? '' };
  };
}
