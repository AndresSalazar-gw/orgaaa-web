/* =========================================================
   ORGAAA · WHATSAPP · WhatsappRepo con Drizzle (la versión real, contra Neon)
   Solo consultas: la lógica está en servicio.ts.
   ========================================================= */
import { and, desc, eq, isNotNull, ne, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { inboundMessages, whatsappLinks } from '../db/schema';
import { CodigoRepetidoError, type WhatsappRepo } from './servicio';

// esCodigoRepetido() reconoce el error de Postgres "valor único repetido" en el índice del código.
function esCodigoRepetido(e: unknown): boolean {
  const err = e as { code?: string; constraint?: string; cause?: { code?: string; constraint?: string } };
  const code = err?.code ?? err?.cause?.code;
  const nombre = err?.constraint ?? err?.cause?.constraint ?? '';
  return code === '23505' && (nombre === '' || nombre.includes('codigo'));
}

export function whatsappRepoDrizzle(db: Db): WhatsappRepo {
  return {
    async buscarPorCodigo(hash) {
      const f = await db.select().from(whatsappLinks).where(eq(whatsappLinks.verifyCodeHash, hash)).limit(1);
      return f[0] ?? null;
    },
    async buscarVerificadoPorNumero(numero) {
      const f = await db
        .select()
        .from(whatsappLinks)
        .where(and(eq(whatsappLinks.phoneE164, numero), isNotNull(whatsappLinks.verifiedAt)))
        .limit(1);
      return f[0] ?? null;
    },
    async vincular(linkId, numero, ahora) {
      // batch = una sola transacción en Neon. Primero se libera el número si lo tenía otra cuenta.
      await db.batch([
        db
          .update(whatsappLinks)
          .set({ phoneE164: null, verifiedAt: null, updatedAt: ahora })
          .where(and(eq(whatsappLinks.phoneE164, numero), ne(whatsappLinks.id, linkId))),
        db
          .update(whatsappLinks)
          .set({ phoneE164: numero, verifiedAt: ahora, verifyCodeHash: null, codeExpiresAt: null, attempts: 0, updatedAt: ahora })
          .where(eq(whatsappLinks.id, linkId)),
      ]);
    },
    async guardarEntrante(d) {
      const f = await db
        .insert(inboundMessages)
        .values(d)
        .onConflictDoNothing({ target: [inboundMessages.source, inboundMessages.externalId] })
        .returning({ id: inboundMessages.id });
      return f[0]?.id ?? null;
    },
    async guardarCodigo(userId, hash, venceEn) {
      try {
        await db
          .insert(whatsappLinks)
          .values({ userId, verifyCodeHash: hash, codeExpiresAt: venceEn })
          .onConflictDoUpdate({
            target: whatsappLinks.userId,
            set: { verifyCodeHash: hash, codeExpiresAt: venceEn, attempts: 0, updatedAt: sql`now()` },
          });
      } catch (e) {
        if (esCodigoRepetido(e)) throw new CodigoRepetidoError();
        throw e;
      }
    },
    async leerVinculo(userId) {
      const f = await db.select().from(whatsappLinks).where(eq(whatsappLinks.userId, userId)).limit(1);
      return f[0] ?? null;
    },
    async listarEntrantes(userId, limite) {
      return db
        .select()
        .from(inboundMessages)
        .where(eq(inboundMessages.userId, userId))
        .orderBy(desc(inboundMessages.receivedAt))
        .limit(limite);
    },
  };
}
