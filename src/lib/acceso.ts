/* =========================================================
   ORGAAA · ACCESO CERRADO (lado del navegador)
   El servidor es quien decide (ORGA_CORREOS_PERMITIDOS, ver src/server/acceso.ts).
   Acá solo se pregunta y se recuerda el correo de quien quedó afuera para la pantalla
   "Todavía estás en lista de espera" y para precargar el formulario de la landing.
   ========================================================= */

const CLAVE = 'orga:espera-email';

// consultarAcceso() pregunta a /api/acceso. true/false = respuesta del servidor; null = no se pudo saber.
export async function consultarAcceso(): Promise<boolean | null> {
  try {
    const r = await fetch('/api/acceso', { cache: 'no-store' });
    if (r.status !== 200) return null;
    const d = (await r.json()) as { permitido?: unknown };
    return typeof d.permitido === 'boolean' ? d.permitido : null;
  } catch {
    return null;
  }
}

// Correo de quien intentó entrar y está en espera (solo en esta pestaña: sessionStorage).
export function recordarCorreoEnEspera(email: string): void {
  try {
    if (email) sessionStorage.setItem(CLAVE, email);
  } catch {}
}
export function correoEnEspera(): string {
  try {
    return sessionStorage.getItem(CLAVE) ?? '';
  } catch {
    return '';
  }
}
