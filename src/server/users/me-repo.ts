/* =========================================================
   ORGAAA · MeRepo con Drizzle (la versión real, contra Neon)
   Solo consultas: la lógica está en me.ts. Todo filtra por el userId de Clerk.
   ========================================================= */
import { eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { userSettings, users, workspaceRules, workspaces } from '../db/schema';
import type { MeRepo } from './me';

export function meRepoDrizzle(db: Db): MeRepo {
  return {
    async buscarUsuario(id) {
      const filas = await db.select().from(users).where(eq(users.id, id)).limit(1);
      return filas[0] ?? null;
    },
    async crearUsuario(datos) {
      // onConflictDoNothing: si dos pedidos llegan juntos, el segundo no falla.
      await db.insert(users).values(datos).onConflictDoNothing({ target: users.id });
    },
    async leerPreferencias(userId) {
      const filas = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
      return filas[0] ?? null;
    },
    async crearPreferencias(userId) {
      // Solo el userId: el resto sale de los default del esquema.
      await db.insert(userSettings).values({ userId }).onConflictDoNothing({ target: userSettings.userId });
    },
    async listarWorkspaces(userId) {
      return db.select().from(workspaces).where(eq(workspaces.userId, userId));
    },
    async listarReglas(userId) {
      return db.select().from(workspaceRules).where(eq(workspaceRules.userId, userId));
    },
    async crearWorkspacesIniciales(userId, filas) {
      if (!filas.length) return;
      const reglas = filas.flatMap((w) =>
        w.keywords.map((value) => ({ workspaceId: w.id, userId, kind: 'keyword' as const, value, weight: 1 })),
      );
      // Una sola transacción: o quedan los workspaces con sus reglas, o nada.
      await db.batch([
        db
          .insert(workspaces)
          .values(filas.map((w) => ({ id: w.id, userId, name: w.name, icon: w.icon, color: w.color, type: w.type, position: w.position })))
          .onConflictDoNothing({ target: workspaces.id }),
        db.insert(workspaceRules).values(reglas).onConflictDoNothing(),
      ]);
    },
  };
}
