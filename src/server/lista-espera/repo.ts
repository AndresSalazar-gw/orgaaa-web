/* =========================================================
   ORGAAA · ListaEsperaRepo con Drizzle (la versión real, contra Neon)
   Solo consultas: la lógica está en servicio.ts.
   ========================================================= */
import { and, asc, eq, lt, lte, or, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { waitlist } from '../db/schema';
import type { ListaEsperaRepo } from './servicio';

export function listaEsperaRepoDrizzle(db: Db): ListaEsperaRepo {
  return {
    async insertarSiNoExiste(fila) {
      const r = await db.insert(waitlist).values(fila).onConflictDoNothing({ target: waitlist.email }).returning({ id: waitlist.id });
      return r.length > 0;
    },
    async posicionDe(email) {
      const [yo] = await db.select({ id: waitlist.id, at: waitlist.createdAt }).from(waitlist).where(eq(waitlist.email, email)).limit(1);
      if (!yo) return null;
      // Cuántos llegaron antes (o a la vez con un id menor), contándome a mí.
      const [r] = await db
        .select({ n: sql<number>`count(*)::int` })
        .from(waitlist)
        .where(or(lt(waitlist.createdAt, yo.at), and(eq(waitlist.createdAt, yo.at), lte(waitlist.id, yo.id))));
      return r?.n ?? null;
    },
    async listar() {
      return db.select().from(waitlist).orderBy(asc(waitlist.createdAt), asc(waitlist.id));
    },
  };
}
