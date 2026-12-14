// @vitest-environment node
/* Pruebas del esquema (src/server/db/schema.ts): reglas que no se pueden romper sin darse cuenta. */
import { is } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import * as schema from '@/server/db/schema';
import { PREFERENCIAS_POR_DEFECTO } from '@/server/users/me';

// Todas las tablas del esquema (lo que no es tabla —enums, tipos— se descarta).
const tablas = (Object.values(schema) as unknown[]).filter((v): v is PgTable => is(v, PgTable));
const config = (t: PgTable) => getTableConfig(t);

describe('esquema de la base', () => {
  it('tiene las 13 tablas (11 base + ai_usage + waitlist)', () => {
    expect(tablas.map((t) => config(t).name).sort()).toEqual(
      [
        'ai_usage',
        'chat_messages',
        'conversations',
        'inbound_messages',
        'reminders',
        'task_events',
        'tasks',
        'user_settings',
        'users',
        'waitlist',
        'whatsapp_links',
        'workspace_rules',
        'workspaces',
      ].sort(),
    );
  });

  it('cada tabla (menos users y waitlist) está ligada al usuario de Clerk y se borra con él', () => {
    for (const t of tablas) {
      const c = config(t);
      // waitlist es de gente que todavía no tiene cuenta.
      if (c.name === 'users' || c.name === 'waitlist') continue;
      const col = c.columns.find((x) => x.name === 'user_id');
      expect(col, `${c.name} no tiene user_id`).toBeDefined();
      expect(col?.notNull, `${c.name}.user_id puede quedar vacío`).toBe(true);
      const fk = c.foreignKeys.find((f) => f.reference().columns.some((x) => x.name === 'user_id'));
      expect(fk?.reference().foreignTable, `${c.name}.user_id no apunta a users`).toBe(schema.users);
      expect(fk?.onDelete, `${c.name} no se borra con el usuario`).toBe('cascade');
    }
  });

  it('las preferencias por defecto del esquema coinciden con las del servicio', () => {
    const cols = config(schema.userSettings).columns;
    const def = (nombre: string) => cols.find((c) => c.name === nombre)?.default;
    expect(def('view')).toBe(PREFERENCIAS_POR_DEFECTO.view);
    expect(def('bg')).toBe(PREFERENCIAS_POR_DEFECTO.bg);
    expect(def('brand_opt')).toBe(PREFERENCIAS_POR_DEFECTO.brandOpt);
    expect(def('digest_channel')).toBe(PREFERENCIAS_POR_DEFECTO.digestChannel);
    expect(def('digest_time')).toBe(PREFERENCIAS_POR_DEFECTO.digestTime);
    expect(def('coach_done')).toBe(PREFERENCIAS_POR_DEFECTO.coachDone);
  });

  it('las tareas guardan fechas reales con zona horaria', () => {
    const cols = config(schema.tasks).columns;
    for (const n of ['due_at', 'created_at', 'started_at', 'completed_at']) {
      const c = cols.find((x) => x.name === n);
      expect(c?.getSQLType(), n).toBe('timestamp with time zone');
    }
    expect(cols.find((x) => x.name === 'planned_for')?.getSQLType()).toBe('date');
  });

  it('WhatsApp: un número por persona y una persona por número; mensajes sin duplicar', () => {
    const wa = config(schema.whatsappLinks).columns;
    expect(wa.find((c) => c.name === 'phone_e164')?.isUnique).toBe(true);
    expect(wa.find((c) => c.name === 'user_id')?.isUnique).toBe(true);
    const unico = config(schema.inboundMessages).indexes.find((i) => i.config.name === 'inbound_messages_origen_unico');
    expect(unico?.config.unique).toBe(true);
  });

  it('lista de espera: email único y consentimientos sin marcar por defecto', () => {
    const cols = config(schema.waitlist).columns;
    expect(cols.find((c) => c.name === 'email')?.isUnique).toBe(true);
    expect(cols.find((c) => c.name === 'consentimiento_email')?.default).toBe(false);
    expect(cols.find((c) => c.name === 'consentimiento_whatsapp')?.default).toBe(false);
  });
});
