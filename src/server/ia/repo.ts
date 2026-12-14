/* =========================================================
   ORGAAA · IA · IaRepo con Drizzle (la versión real, contra Neon)
   Solo consultas: la lógica está en servicio.ts.
   ========================================================= */
import { and, asc, desc, eq, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm';
import type { Db } from '../db/client';
import { aiUsage, inboundMessages, taskEvents, tasks, users, workspaces } from '../db/schema';
import type { Correccion } from '../tareas/servicio';
import { MAX_CORRECCIONES, MAX_EJEMPLOS_POR_WS } from './prompt';
import type { CierreEntrante, IaRepo } from './servicio';

// set() traduce el cierre a columnas de inbound_messages.
function columnas(c: CierreEntrante, ahora: Date) {
  return {
    aiStatus: c.aiStatus,
    aiAt: ahora,
    ...(c.aiError !== undefined ? { aiError: c.aiError } : {}),
    ...(c.transcript !== undefined ? { transcript: c.transcript } : {}),
    ...(c.gist !== undefined ? { gist: c.gist } : {}),
  };
}

export function iaRepoDrizzle(db: Db): IaRepo {
  return {
    async reclamar(id, ahora, trabadoAntesDe) {
      const f = await db
        .update(inboundMessages)
        .set({ aiStatus: 'processing', aiAt: ahora, aiError: null })
        .where(
          and(
            eq(inboundMessages.id, id),
            or(
              eq(inboundMessages.aiStatus, 'pending'),
              and(eq(inboundMessages.aiStatus, 'processing'), lt(inboundMessages.aiAt, trabadoAntesDe)),
            ),
          ),
        )
        .returning({
          id: inboundMessages.id,
          userId: inboundMessages.userId,
          body: inboundMessages.body,
          fromName: inboundMessages.fromName,
          raw: inboundMessages.raw,
        });
      const m = f[0];
      if (!m) return null;
      return { id: m.id, userId: m.userId, body: m.body ?? '', fromName: m.fromName, raw: (m.raw ?? {}) as Record<string, string> };
    },

    async contexto(userId) {
      const [u, ws, conWs, sueltas, eventos] = await Promise.all([
        db.select({ tz: users.timezone }).from(users).where(eq(users.id, userId)).limit(1),
        db
          .select({ id: workspaces.id, name: workspaces.name, type: workspaces.type, description: workspaces.description })
          .from(workspaces)
          .where(and(eq(workspaces.userId, userId), isNull(workspaces.archivedAt)))
          .orderBy(asc(workspaces.position), asc(workspaces.createdAt)),
        // Ejemplos: las tareas más nuevas con workspace (abiertas o hechas); después se toman 5 por workspace.
        db
          .select({ title: tasks.title, ws: tasks.workspaceId })
          .from(tasks)
          .where(and(eq(tasks.userId, userId), isNotNull(tasks.workspaceId), inArray(tasks.status, ['open', 'moved', 'done'])))
          .orderBy(desc(tasks.createdAt))
          .limit(80),
        db
          .select({ title: tasks.title, ws: tasks.workspaceId })
          .from(tasks)
          .where(and(eq(tasks.userId, userId), isNull(tasks.workspaceId), inArray(tasks.status, ['open', 'moved'])))
          .orderBy(desc(tasks.createdAt))
          .limit(8),
        // Correcciones: la persona movió una tarea de workspace (meta.correccion en task_events).
        db
          .select({ meta: taskEvents.meta })
          .from(taskEvents)
          .where(and(eq(taskEvents.userId, userId), sql`${taskEvents.meta} -> 'correccion' is not null`))
          .orderBy(desc(taskEvents.at))
          .limit(MAX_CORRECCIONES),
      ]);
      const ejemplos = new Map<string, string[]>();
      for (const t of conWs) {
        if (!t.ws) continue;
        const l = ejemplos.get(t.ws) ?? [];
        if (l.length < MAX_EJEMPLOS_POR_WS) l.push(t.title);
        ejemplos.set(t.ws, l);
      }
      return {
        tz: u[0]?.tz ?? 'America/El_Salvador',
        workspaces: ws.map((w) => ({ ...w, ejemplos: ejemplos.get(w.id) ?? [] })),
        tareas: sueltas,
        correcciones: eventos
          .map((e) => (e.meta as { correccion?: Correccion } | null)?.correccion)
          .filter((c): c is Correccion => !!c && typeof c.titulo === 'string')
          .map((c) => ({ titulo: c.titulo, de: c.de ?? null, a: c.a ?? null })),
      };
    },

    async procesadosHoy(userId, tz, hoy) {
      const f = await db
        .select({ n: sql<number>`count(distinct ${aiUsage.inboundMessageId})::int` })
        .from(aiUsage)
        .where(and(eq(aiUsage.userId, userId), sql`(${aiUsage.createdAt} at time zone ${tz})::date = ${hoy}::date`));
      return Number(f[0]?.n ?? 0);
    },

    async registrarUso(fila) {
      await db.insert(aiUsage).values(fila);
    },

    async yaTieneTarea(id) {
      const f = await db.select({ t: inboundMessages.taskId }).from(inboundMessages).where(eq(inboundMessages.id, id)).limit(1);
      return !!f[0]?.t;
    },

    async cerrar(id, c, ahora) {
      await db.update(inboundMessages).set(columnas(c, ahora)).where(eq(inboundMessages.id, id));
    },

    async guardarTareas(id, userId, nuevas, eventos, c, ahora) {
      await db.batch([
        db.insert(tasks).values(nuevas).onConflictDoNothing({ target: tasks.id }),
        db.insert(taskEvents).values(eventos).onConflictDoNothing({ target: taskEvents.id }),
        db
          .update(inboundMessages)
          .set({
            ...columnas(c, ahora),
            status: 'converted',
            // La primera tarea queda como "la" tarea del mensaje (si no tenía una).
            taskId: sql`coalesce(${inboundMessages.taskId}, ${nuevas[0].id}::uuid)`,
          })
          .where(and(eq(inboundMessages.id, id), eq(inboundMessages.userId, userId))),
      ]);
    },
  };
}
