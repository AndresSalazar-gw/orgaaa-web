/* =========================================================
   ORGAAA · CONFIGURACIÓN DE DRIZZLE-KIT (migraciones)
   - npm run db:generate → compara el esquema con las migraciones y crea el SQL nuevo en drizzle/
   - npm run db:migrate  → aplica a la base las migraciones que falten
   - npm run db:studio   → abre Drizzle Studio para ver y editar las tablas en el navegador
   Para migrar usa DATABASE_URL_UNPOOLED (conexión directa, sin el "pooler" de Neon).
   Las variables se leen de .env.local con el mismo cargador de Next.js; nunca se imprimen.
   ========================================================= */
import { loadEnvConfig } from '@next/env';
import { defineConfig } from 'drizzle-kit';

// Carga .env.local (y .env) igual que `next dev`, sin mostrar nada.
loadEnvConfig(process.cwd());

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  throw new Error('Falta DATABASE_URL_UNPOOLED (o DATABASE_URL) en .env.local para correr drizzle-kit.');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/db/schema.ts',
  out: './drizzle',
  dbCredentials: { url },
  // Las migraciones quedan registradas en la tabla drizzle.__drizzle_migrations.
  strict: true,
  verbose: true,
});
