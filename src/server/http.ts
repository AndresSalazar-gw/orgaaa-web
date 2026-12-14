/* =========================================================
   ORGAAA · AYUDAS HTTP DE LAS RUTAS CON SESIÓN
   Lo que comparten /api/me, /api/inbox y /api/whatsapp/*: responder JSON sin caché
   y traducir los errores conocidos. (Este archivo sí es "de Next": usa Response.)
   ========================================================= */
import { SinBaseError } from './db/client';

// json() responde JSON sin caché (son datos de una persona).
export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

// errorDe() convierte un error en una respuesta clara, sin mostrar datos de conexión.
export function errorDe(ruta: string, e: unknown) {
  if (e instanceof SinBaseError) return json({ error: 'La base de datos no está configurada.' }, 503);
  console.error(ruta + ':', e instanceof Error ? e.name + ': ' + e.message : e);
  return json({ error: 'Algo falló. Probá otra vez.' }, 500);
}

// ipDe() saca la IP de quien pide (la primera de x-forwarded-for, que pone Vercel).
export function ipDe(req: Request): string {
  const primera = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return primera || req.headers.get('x-real-ip') || 'desconocida';
}
