/* =========================================================
   ORGAAA · QUIÉN PUEDE ENTRAR (acceso cerrado)
   El registro público está cerrado: solo entran los correos de ORGA_CORREOS_PERMITIDOS
   (lista separada por comas). Los de ORGA_ADMINS también entran y además pueden bajar la lista de espera.
   Si la variable no está, no entra nadie (cerrado por defecto).
   Lógica pura: no depende de Next.js ni de Clerk.
   ========================================================= */

// normalizarCorreo() deja el correo sin espacios y en minúsculas.
export const normalizarCorreo = (email: string) => email.trim().toLowerCase();

// listaDeCorreos() convierte "a@x.com, B@y.com" en un Set normalizado.
export function listaDeCorreos(valor: string | undefined | null): Set<string> {
  return new Set(
    (valor ?? '')
      .split(/[,;\s]+/)
      .map(normalizarCorreo)
      .filter((c) => c.includes('@')),
  );
}

type Env = Record<string, string | undefined>;

// esAdmin() dice si el correo está en ORGA_ADMINS.
export function esAdmin(email: string | null | undefined, env: Env = process.env): boolean {
  return !!email && listaDeCorreos(env.ORGA_ADMINS).has(normalizarCorreo(email));
}

// correoPermitido() dice si el correo puede usar la app (permitidos + admins).
export function correoPermitido(email: string | null | undefined, env: Env = process.env): boolean {
  if (!email) return false;
  return listaDeCorreos(env.ORGA_CORREOS_PERMITIDOS).has(normalizarCorreo(email)) || esAdmin(email, env);
}
