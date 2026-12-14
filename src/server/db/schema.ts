/* =========================================================
   ORGAAA · ESQUEMA DE LA BASE DE DATOS (Postgres en Neon, con Drizzle)
   Todas las tablas cuelgan del usuario de Clerk (users.id = el userId "user_…" de Clerk).
   Si el usuario se borra, se borra todo lo suyo (onDelete: 'cascade').
   Este archivo no depende de Next.js: se puede llevar tal cual a un servidor Nest.
   Para cambiar algo: editar acá → npm run db:generate → revisar el SQL en drizzle/ → npm run db:migrate.
   ========================================================= */
import { sql } from 'drizzle-orm';
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  smallint,
  type AnyPgColumn,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/* ---------- valores fijos (enums) ---------- */
// De dónde vino una tarea o un mensaje (las mismas claves que usa la app: wa, slack…).
export const sourceEnum = pgEnum('source', ['wa', 'slack', 'gcal', 'notion', 'gmail', 'voz', 'manual', 'orga']);
// Estado de una tarea. "moved" = pasada a otro día, sin culpa.
export const taskStatusEnum = pgEnum('task_status', ['open', 'done', 'moved', 'archived']);
// Lo que le puede pasar a una tarea: es el registro para "aprende de tu ritmo".
export const taskEventTypeEnum = pgEnum('task_event_type', [
  'created',
  'started',
  'focus_started',
  'focus_ended',
  'completed',
  'reopened',
  'moved',
  'reprioritized',
  'updated',
]);
// Tipos de regla para clasificar tareas en un workspace (canal, persona, palabra clave, horario).
export const ruleKindEnum = pgEnum('rule_kind', ['channel', 'person', 'keyword', 'time']);
// Quién habla en Hey Orga.
export const chatRoleEnum = pgEnum('chat_role', ['user', 'assistant']);
// Qué pasó con un mensaje entrante ("Te escribieron").
export const inboundStatusEnum = pgEnum('inbound_status', ['new', 'read', 'converted', 'ignored']);
// Qué trae un mensaje entrante: texto, audio (nota de voz) o foto (captura, pizarra, recibo…).
export const inboundKindEnum = pgEnum('inbound_kind', ['text', 'audio', 'image', 'other']);
// En qué va Orga con un mensaje entrante (la IA lo procesa en segundo plano):
// pending = en cola · processing = leyendo · done = creó tareas · no_action = nada accionable ·
// failed = falló (OpenAI, descarga, tipo de archivo) · limited = se llegó al límite del día · off = IA apagada.
// Todo lo que no sea "done" se puede pasar a tarea a mano ("→ tarea"): nada se pierde.
export const aiStatusEnum = pgEnum('ai_status', ['pending', 'processing', 'done', 'no_action', 'failed', 'limited', 'off']);

// Columnas de fecha que se repiten. timestamptz = fecha y hora real, guardada en UTC.
const creada = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const actualizada = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

/* ---------- usuarios ---------- */
// users: una fila por persona. El id ES el userId de Clerk.
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().default(''),
  name: text('name').notNull().default(''),
  // Lo que cuenta en "Crear perfil".
  rubro: text('rubro'),
  usos: text('usos').array().notNull().default(sql`'{}'::text[]`),
  apps: text('apps').array().notNull().default(sql`'{}'::text[]`),
  fuente: text('fuente'),
  // Zona horaria (IANA). Con ella se calcula "hoy", "mañana" y la hora local de cada evento.
  timezone: text('timezone').notNull().default('America/El_Salvador'),
  onboardedAt: timestamp('onboarded_at', { withTimezone: true }),
  createdAt: creada(),
  updatedAt: actualizada(),
});

// user_settings: preferencias de la app (una fila por usuario).
export const userSettings = pgTable('user_settings', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  view: text('view').notNull().default('cards'), // vista de Hoy: cards | kanban | libreta
  bg: text('bg').notNull().default('tinta'), // fondo de la app: tinta | degradado
  brandOpt: text('brand_opt').notNull().default('a'), // vista de la bienvenida: a (Noche) | b (Naranja)
  digestChannel: text('digest_channel').notNull().default('wa'), // por dónde llega el resumen diario
  digestTime: text('digest_time').notNull().default('7am'), // a qué hora llega
  coachDone: boolean('coach_done').notNull().default(false), // ya vio el tutorial
  updatedAt: actualizada(),
});

/* ---------- workspaces ---------- */
export const workspaces = pgTable(
  'workspaces',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Para Orga for Teams (más adelante): workspace compartido de un equipo. Por ahora siempre vacío.
    teamId: uuid('team_id'),
    name: text('name').notNull(),
    icon: text('icon').notNull().default(''),
    color: text('color').notNull().default('#EF7A35'),
    type: text('type').notNull().default('Personal'),
    // "¿De qué se trata?" (opcional): con esto Orga entiende qué tareas van acá.
    description: text('description'),
    position: integer('position').notNull().default(0),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: creada(),
    updatedAt: actualizada(),
  },
  (t) => [index('workspaces_user_idx').on(t.userId)],
);

// workspace_rules: una fila por regla para que Orga sepa a qué workspace va cada cosa.
export const workspaceRules = pgTable(
  'workspace_rules',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => workspaces.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: ruleKindEnum('kind').notNull(),
    value: text('value').notNull(),
    weight: smallint('weight').notNull().default(1),
    createdAt: creada(),
  },
  (t) => [uniqueIndex('workspace_rules_unica').on(t.workspaceId, t.kind, t.value)],
);

/* ---------- tareas ---------- */
export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id').references(() => workspaces.id, { onDelete: 'set null' }), // vacío = Orga no supo dónde va
    title: text('title').notNull(),
    firstStep: text('first_step'), // primer paso para empezar
    source: sourceEnum('source').notNull().default('manual'),
    sourceFrom: text('source_from'), // quién la mandó (Graciela, Diego…)
    sourceChat: text('source_chat'), // en qué chat o canal
    dueAt: timestamp('due_at', { withTimezone: true }), // fecha límite real (con hora)
    dueNote: text('due_note'), // cómo lo dijo la persona ("antes del 20")
    plannedFor: date('planned_for'), // día en que se piensa hacer, en la zona horaria del usuario
    priority: smallint('priority').notNull().default(2),
    // Con decimales: Hey Orga mete tareas entre dos (-2 + i·0,01) sin renumerar las demás.
    sortOrder: doublePrecision('sort_order').notNull().default(0),
    estimateMin: integer('estimate_min'),
    status: taskStatusEnum('status').notNull().default('open'),
    movedCount: integer('moved_count').notNull().default(0), // cuántas veces se pasó a otro día
    // Mensaje de "Te escribieron" del que salió (un mensaje puede dar varias tareas).
    inboundMessageId: uuid('inbound_message_id').references((): AnyPgColumn => inboundMessages.id, { onDelete: 'set null' }),
    // La creó Orga sola (IA) desde un mensaje: en Hoy aparece el banner para corregirla.
    aiCreated: boolean('ai_created').notNull().default(false),
    aiConfidence: doublePrecision('ai_confidence'), // 0 a 1
    // "Por revisar": a Orga le faltó algo importante (o no estaba segura). Qué falta: fecha, workspace, detalle.
    needsReview: boolean('needs_review').notNull().default(false),
    reviewMissing: text('review_missing').array().notNull().default(sql`'{}'::text[]`),
    // Cuándo se cerró el banner ("Listo"). Vacío = el banner sigue a la vista.
    suggestionClosedAt: timestamp('suggestion_closed_at', { withTimezone: true }),
    createdAt: creada(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    updatedAt: actualizada(),
  },
  (t) => [
    index('tasks_user_estado_dia_idx').on(t.userId, t.status, t.plannedFor),
    index('tasks_workspace_idx').on(t.workspaceId),
  ],
);

// task_events: una fila por cada cosa que le pasa a una tarea, con la hora exacta ("aprende de tu ritmo").
export const taskEvents = pgTable(
  'task_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    type: taskEventTypeEnum('type').notNull(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    // Zona horaria del usuario en ese momento (para saber la hora local aunque después viaje).
    timezone: text('timezone'),
    meta: jsonb('meta'), // detalles extra (minutos de foco, de qué día a qué día se movió…)
  },
  (t) => [index('task_events_user_at_idx').on(t.userId, t.at), index('task_events_task_idx').on(t.taskId)],
);

/* ---------- Hey Orga ---------- */
// conversations: cada "Nueva charla" empieza una conversación.
export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('conversations_user_idx').on(t.userId, t.lastMessageAt)],
);

export const chatMessages = pgTable(
  'chat_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: chatRoleEnum('role').notNull(),
    text: text('text').notNull(),
    viaVoice: boolean('via_voice').notNull().default(false),
    payload: jsonb('payload'), // tarjetas, razón del orden, borradores… (lo que hoy va en ChatMsg)
    createdAt: creada(),
  },
  (t) => [index('chat_messages_conv_idx').on(t.conversationId, t.createdAt)],
);

// reminders: "recordame…". sent_at vacío = todavía no se avisó.
export const reminders = pgTable(
  'reminders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    remindAt: timestamp('remind_at', { withTimezone: true }).notNull(),
    channel: text('channel').notNull().default('app'), // app | wa
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: creada(),
  },
  (t) => [index('reminders_pendientes_idx').on(t.remindAt).where(sql`${t.sentAt} is null`)],
);

/* ---------- WhatsApp ---------- */
// whatsapp_links: el número de WhatsApp de cada usuario. Se vincula con un código de verificación:
// la app genera el código (todavía sin número) y, cuando llega por WhatsApp, se guarda el número.
// Un número pertenece a una sola persona y cada persona tiene un solo número.
export const whatsappLinks = pgTable(
  'whatsapp_links',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    // Formato internacional (+50370000000). Vacío mientras la vinculación está pendiente.
    phoneE164: text('phone_e164').unique(),
    // El código se guarda cifrado (HMAC), nunca en texto. Vacío cuando ya se usó o no hay código.
    verifyCodeHash: text('verify_code_hash'),
    codeExpiresAt: timestamp('code_expires_at', { withTimezone: true }),
    attempts: smallint('attempts').notNull().default(0),
    verifiedAt: timestamp('verified_at', { withTimezone: true }), // vacío = todavía no verificado
    createdAt: creada(),
    updatedAt: actualizada(),
  },
  // Para encontrar el código rápido cuando llega por WhatsApp (y que no se repita entre personas).
  (t) => [uniqueIndex('whatsapp_links_codigo_unico').on(t.verifyCodeHash).where(sql`${t.verifyCodeHash} is not null`)],
);

// inbound_messages: lo que le escriben al usuario y Orga lee ("Te escribieron").
// (source, external_id) es único: si WhatsApp manda dos veces el mismo mensaje, no se duplica.
export const inboundMessages = pgTable(
  'inbound_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    source: sourceEnum('source').notNull(),
    externalId: text('external_id').notNull(), // id del mensaje en WhatsApp/Slack…
    fromName: text('from_name'),
    fromHandle: text('from_handle'), // número o usuario de quien escribe
    chatName: text('chat_name'),
    body: text('body'),
    gist: text('gist'), // resumen corto que hace Orga
    receivedAt: timestamp('received_at', { withTimezone: true }).notNull(),
    status: inboundStatusEnum('status').notNull().default('new'),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }), // tarea que creó
    raw: jsonb('raw'), // el mensaje original, para revisar si algo falla
    kind: inboundKindEnum('kind').notNull().default('text'),
    // Lo que entendió Orga: la transcripción del audio o la descripción de la foto.
    transcript: text('transcript'),
    aiStatus: aiStatusEnum('ai_status'), // vacío = mensaje de antes de la IA
    aiError: text('ai_error'), // motivo corto si falló (nunca el texto del mensaje)
    aiAt: timestamp('ai_at', { withTimezone: true }), // último cambio de ai_status
    createdAt: creada(),
  },
  (t) => [
    uniqueIndex('inbound_messages_origen_unico').on(t.source, t.externalId),
    index('inbound_messages_user_idx').on(t.userId, t.receivedAt),
  ],
);

/* ---------- IA ---------- */
// ai_usage: una fila por cada llamada a OpenAI, con tokens y costo aproximado (para saber cuánto gastamos
// y para el límite diario por usuario). Ej.: select sum(cost_usd) from ai_usage where created_at > now() - interval '30 days';
export const aiUsage = pgTable(
  'ai_usage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    inboundMessageId: uuid('inbound_message_id').references(() => inboundMessages.id, { onDelete: 'set null' }),
    kind: text('kind').notNull(), // transcribir | organizar
    model: text('model').notNull(),
    inputTokens: integer('input_tokens'),
    cachedInputTokens: integer('cached_input_tokens'),
    outputTokens: integer('output_tokens'),
    audioSeconds: doublePrecision('audio_seconds'),
    costUsd: numeric('cost_usd', { precision: 12, scale: 6 }).notNull().default('0'),
    ok: boolean('ok').notNull().default(true),
    createdAt: creada(),
  },
  (t) => [index('ai_usage_user_at_idx').on(t.userId, t.createdAt)],
);

/* ---------- lista de espera (landing pública) ---------- */
// Qué hace la persona que se anota (la landing pregunta "¿Estudiás, trabajás o las dos?").
export const waitlistPerfilEnum = pgEnum('waitlist_perfil', ['estudia', 'trabaja', 'ambos']);

// waitlist: gente que se anotó desde la landing. NO cuelga de users: todavía no tiene cuenta.
// El email se guarda normalizado (sin espacios y en minúsculas) y es único: anotarse dos veces no duplica.
// La posición ("Sos el #N") se calcula por orden de llegada (created_at, id).
export const waitlist = pgTable(
  'waitlist',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nombre: text('nombre').notNull(),
    email: text('email').notNull().unique(),
    whatsapp: text('whatsapp'), // formato internacional (+50370000000), opcional
    perfil: waitlistPerfilEnum('perfil').notNull(),
    // Permisos separados y explícitos (los checkboxes arrancan sin marcar).
    consentimientoEmail: boolean('consentimiento_email').notNull().default(false),
    consentimientoWhatsapp: boolean('consentimiento_whatsapp').notNull().default(false),
    // De dónde vino (?src=qr-evento) y las UTM de la campaña, si las hay.
    fuente: text('fuente'),
    utmSource: text('utm_source'),
    utmMedium: text('utm_medium'),
    utmCampaign: text('utm_campaign'),
    utmContent: text('utm_content'),
    utmTerm: text('utm_term'),
    createdAt: creada(),
  },
  (t) => [index('waitlist_orden_idx').on(t.createdAt, t.id)],
);

// Tipos de fila, para usar en el resto del servidor.
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserSettings = typeof userSettings.$inferSelect;
export type Workspace = typeof workspaces.$inferSelect;
export type NewWorkspace = typeof workspaces.$inferInsert;
export type WorkspaceRule = typeof workspaceRules.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
export type TaskEvent = typeof taskEvents.$inferSelect;
export type NewTaskEvent = typeof taskEvents.$inferInsert;
export type WhatsappLink = typeof whatsappLinks.$inferSelect;
export type InboundMessage = typeof inboundMessages.$inferSelect;
export type NewAiUsage = typeof aiUsage.$inferInsert;
export type Waitlist = typeof waitlist.$inferSelect;
export type NewWaitlist = typeof waitlist.$inferInsert;
