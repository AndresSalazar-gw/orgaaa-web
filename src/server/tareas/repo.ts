/* =========================================================
   ORGAAA · TareasRepo con Drizzle (la versión real, contra Neon)
   Solo consultas: la lógica está en servicio.ts. Todo filtra por el userId de Clerk.
   guardar() manda todas las escrituras de un lote en UN db.batch (una sola transacción en Neon):
   o se guarda todo el lote, o nada (y la app lo reintenta sin duplicar).
   ========================================================= */
import { and, asc, eq, gte, inArray, isNull, or, sql } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import type { Db } from '../db/client';
import { inboundMessages, taskEvents, tasks, users, workspaceRules, workspaces } from '../db/schema';
import type { Escritura, TareasRepo } from './servicio';

export function tareasRepoDrizzle(db: Db): TareasRepo {
  // sentencias() traduce cada escritura a una consulta de Drizzle (sin ejecutarla todavía).
  function sentencias(userId: string, e: Escritura): BatchItem<'pg'>[] {
    switch (e.t) {
      case 'tarea.insertar':
        return [db.insert(tasks).values(e.fila).onConflictDoNothing({ target: tasks.id })];
      case 'tarea.actualizar':
        return [db.update(tasks).set(e.set).where(and(eq(tasks.id, e.id), eq(tasks.userId, userId)))];
      case 'evento':
        // El id del evento es el opId: un reintento no lo duplica.
        return [db.insert(taskEvents).values(e.fila).onConflictDoNothing({ target: taskEvents.id })];
      case 'entrante.ligar':
        // Solo si el mensaje todavía no tenía tarea (el primero que llega gana).
        return [
          db
            .update(inboundMessages)
            .set({ taskId: e.taskId, status: 'converted' })
            .where(and(eq(inboundMessages.id, e.id), eq(inboundMessages.userId, userId), isNull(inboundMessages.taskId))),
        ];
      case 'ws.insertar': {
        const s: BatchItem<'pg'>[] = [db.insert(workspaces).values(e.fila).onConflictDoNothing({ target: workspaces.id })];
        if (e.reglas.length)
          s.push(db.insert(workspaceRules).values(e.reglas.map((r) => ({ ...r, workspaceId: e.fila.id!, userId }))).onConflictDoNothing());
        return s;
      }
      case 'reglas.reemplazar': {
        const s: BatchItem<'pg'>[] = [
          db.delete(workspaceRules).where(and(eq(workspaceRules.workspaceId, e.wsId), eq(workspaceRules.userId, userId))),
        ];
        if (e.reglas.length)
          s.push(db.insert(workspaceRules).values(e.reglas.map((r) => ({ ...r, workspaceId: e.wsId, userId }))).onConflictDoNothing());
        return s;
      }
      case 'ws.actualizar':
        return [db.update(workspaces).set(e.set).where(and(eq(workspaces.id, e.id), eq(workspaces.userId, userId)))];
      case 'ws.archivar':
        return [
          db
            .update(tasks)
            .set({ workspaceId: null, updatedAt: e.at })
            .where(and(eq(tasks.workspaceId, e.id), eq(tasks.userId, userId))),
          db
            .update(workspaces)
            .set({ archivedAt: e.at, updatedAt: e.at })
            .where(and(eq(workspaces.id, e.id), eq(workspaces.userId, userId))),
        ];
      case 'usuario.perfil':
        return [
          db
            .update(users)
            .set({
              ...e.set,
              // La primera vez que termina "Crear perfil" queda la fecha; después no se pisa.
              ...(e.onboardedAt ? { onboardedAt: sql`coalesce(${users.onboardedAt}, ${e.onboardedAt.toISOString()}::timestamptz)` } : {}),
              updatedAt: sql`now()`,
            })
            .where(eq(users.id, userId)),
        ];
    }
  }

  return {
    async zonaDe(userId) {
      const f = await db.select({ tz: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
      return f[0]?.tz ?? null;
    },
    async tareasPorIds(ids) {
      return db
        .select({
          id: tasks.id,
          userId: tasks.userId,
          status: tasks.status,
          plannedFor: tasks.plannedFor,
          startedAt: tasks.startedAt,
          movedCount: tasks.movedCount,
          needsReview: tasks.needsReview,
          reviewMissing: tasks.reviewMissing,
          workspaceId: tasks.workspaceId,
          title: tasks.title,
        })
        .from(tasks)
        .where(inArray(tasks.id, ids));
    },
    async workspacesPorIds(ids) {
      return db.select({ id: workspaces.id, userId: workspaces.userId }).from(workspaces).where(inArray(workspaces.id, ids));
    },
    async workspacesDe(userId) {
      const f = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(and(eq(workspaces.userId, userId), isNull(workspaces.archivedAt)));
      return f.map((w) => w.id);
    },
    async tareasDeWs(userId, wsId) {
      const f = await db
        .select({ id: tasks.id })
        .from(tasks)
        .where(and(eq(tasks.userId, userId), eq(tasks.workspaceId, wsId)));
      return f.map((t) => t.id);
    },
    async eventosExistentes(ids) {
      const f = await db.select({ id: taskEvents.id }).from(taskEvents).where(inArray(taskEvents.id, ids));
      return f.map((e) => e.id);
    },
    async entrante(userId, id) {
      const f = await db
        .select({ id: inboundMessages.id, taskId: inboundMessages.taskId })
        .from(inboundMessages)
        .where(and(eq(inboundMessages.id, id), eq(inboundMessages.userId, userId)))
        .limit(1);
      return f[0] ?? null;
    },
    async guardar(userId, escrituras) {
      const s = escrituras.flatMap((e) => sentencias(userId, e));
      if (!s.length) return;
      await db.batch(s as [BatchItem<'pg'>, ...BatchItem<'pg'>[]]);
    },
    async listarTareas(userId, cerradasDesde) {
      const filas = await db
        .select({ tarea: tasks, inboundId: inboundMessages.id })
        .from(tasks)
        .leftJoin(inboundMessages, and(eq(inboundMessages.taskId, tasks.id), eq(inboundMessages.userId, userId)))
        .where(
          and(
            eq(tasks.userId, userId),
            or(inArray(tasks.status, ['open', 'moved']), and(eq(tasks.status, 'done'), gte(tasks.completedAt, cerradasDesde))),
          ),
        )
        .orderBy(asc(tasks.sortOrder), asc(tasks.createdAt))
        .limit(500);
      // Si (por error) dos mensajes apuntan a la misma tarea, la tarea va una sola vez.
      // Las tareas que la IA sacó de un mensaje (pueden ser varias) lo guardan en inbound_message_id.
      const vistas = new Set<string>();
      return filas
        .filter((f) => !vistas.has(f.tarea.id) && vistas.add(f.tarea.id))
        .map((f) => ({ tarea: f.tarea, inboundId: f.inboundId ?? f.tarea.inboundMessageId ?? null }));
    },
  };
}
