/* =========================================================
   ORGAAA · CONEXIÓN A LA BASE (Neon + Drizzle)
   Usa el driver HTTP de Neon: cada consulta es un pedido HTTPS corto, ideal para funciones
   serverless (Vercel) y también sirve en un servidor normal (Nest).
   La dirección sale de DATABASE_URL (la pone la integración de Neon en Vercel).
   No importa nada de Next.js.
   ========================================================= */
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export type Db = ReturnType<typeof crearDb>;

// crearDb() arma un cliente para una URL de conexión.
export function crearDb(url: string) {
  return drizzle(neon(url), { schema });
}

let cliente: Db | null = null;

// getDb() devuelve el cliente de la app (se crea la primera vez que se usa).
// Si falta DATABASE_URL tira un error claro, sin mostrar ningún valor.
export function getDb(): Db {
  if (cliente) return cliente;
  const url = process.env.DATABASE_URL;
  if (!url) throw new SinBaseError();
  cliente = crearDb(url);
  return cliente;
}

// Error propio para responder 503 ("todavía no hay base") en vez de un 500 genérico.
export class SinBaseError extends Error {
  constructor() {
    super('Falta la variable DATABASE_URL (conexión a la base de datos).');
    this.name = 'SinBaseError';
  }
}
