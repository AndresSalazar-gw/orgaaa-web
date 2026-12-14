/* =========================================================
   ORGAAA · LISTA DE ESPERA (lógica pura, sin Next.js ni Drizzle)
   - leerAnotacion(): valida lo que manda la landing (zod) y lo deja normalizado.
   - anotar(): guarda a la persona si es nueva y devuelve su posición ("Sos el #N").
     Si el correo ya estaba, NO es un error: responde su posición de siempre.
   - csvDeLista(): arma el CSV para el export de admins (a prueba de fórmulas de Excel).
   Habla con la base a través de un ListaEsperaRepo (real en repo.ts, en memoria en los tests).
   ========================================================= */
import { z } from 'zod';
import type { NewWaitlist, Waitlist } from '../db/schema';
import { numeroE164 } from '../whatsapp/proveedor';

export const PERFILES = ['estudia', 'trabaja', 'ambos'] as const;
export type Perfil = (typeof PERFILES)[number];

// Lo que necesita el servicio de la base.
export interface ListaEsperaRepo {
  // Inserta si el email no existe. Devuelve true si la fila es nueva.
  insertarSiNoExiste(fila: NewWaitlist): Promise<boolean>;
  // Posición (1, 2, 3…) por orden de llegada; null si el email no está.
  posicionDe(email: string): Promise<number | null>;
  // Todas las filas, de la más vieja a la más nueva.
  listar(): Promise<Waitlist[]>;
}

// texto() = texto corto opcional: recorta espacios y deja null si queda vacío.
const texto = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

const esquema = z.object({
  nombre: z.string().trim().min(1, 'Contanos tu nombre.').max(80, 'Ese nombre es muy largo.'),
  email: z.string().trim().toLowerCase().max(254, 'Revisá tu correo.').pipe(z.email('Revisá tu correo.')),
  whatsapp: texto(30),
  perfil: z.enum(PERFILES, 'Elegí una opción.'),
  consentimientoEmail: z.boolean().default(false),
  consentimientoWhatsapp: z.boolean().default(false),
  fuente: texto(60),
  utm: z
    .object({ source: texto(100), medium: texto(100), campaign: texto(100), content: texto(100), term: texto(100) })
    .partial()
    .nullish(),
  // Trampa para bots: el campo está escondido en la landing; una persona nunca lo llena.
  sitioWeb: z.string().max(500).nullish(),
});

export type Anotacion = { fila: NewWaitlist; esBot: boolean };
export type ErrorAnotacion = { error: string; campos: Record<string, string> };

// leerAnotacion() valida el cuerpo del pedido. Devuelve la fila lista para guardar o los errores por campo.
export function leerAnotacion(cuerpo: unknown): Anotacion | ErrorAnotacion {
  const r = esquema.safeParse(cuerpo);
  if (!r.success) {
    const campos: Record<string, string> = {};
    for (const i of r.error.issues) {
      const k = String(i.path[0] ?? 'form');
      campos[k] ??= i.message;
    }
    return { error: 'Revisá los datos del formulario.', campos };
  }
  const d = r.data;
  let whatsapp: string | null = null;
  if (d.whatsapp) {
    whatsapp = numeroE164(d.whatsapp);
    if (!whatsapp) return { error: 'Revisá los datos del formulario.', campos: { whatsapp: 'Revisá tu número (con código de país).' } };
  }
  if (d.consentimientoWhatsapp && !whatsapp)
    return { error: 'Revisá los datos del formulario.', campos: { whatsapp: 'Para avisarte por WhatsApp necesitamos tu número.' } };
  return {
    esBot: !!d.sitioWeb?.trim(),
    fila: {
      nombre: d.nombre,
      email: d.email,
      whatsapp,
      perfil: d.perfil,
      consentimientoEmail: d.consentimientoEmail,
      consentimientoWhatsapp: d.consentimientoWhatsapp,
      fuente: d.fuente,
      utmSource: d.utm?.source ?? null,
      utmMedium: d.utm?.medium ?? null,
      utmCampaign: d.utm?.campaign ?? null,
      utmContent: d.utm?.content ?? null,
      utmTerm: d.utm?.term ?? null,
    },
  };
}

// anotar() guarda a la persona (si es nueva) y devuelve su posición.
export async function anotar(repo: ListaEsperaRepo, fila: NewWaitlist): Promise<{ posicion: number; yaEstaba: boolean }> {
  const nueva = await repo.insertarSiNoExiste(fila);
  const posicion = await repo.posicionDe(fila.email);
  if (posicion == null) throw new Error('La fila de la lista de espera no aparece después de guardarla.');
  return { posicion, yaEstaba: !nueva };
}

/* ---------- CSV ---------- */
export const COLUMNAS_CSV = [
  'posicion',
  'nombre',
  'email',
  'whatsapp',
  'perfil',
  'consentimiento_email',
  'consentimiento_whatsapp',
  'fuente',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'created_at',
] as const;

// celda() escapa una celda de CSV. Si un texto empieza con = + - @ (o tab/enter), Excel/Sheets
// lo tomaría como fórmula: se le antepone ' para que quede como texto.
export function celda(v: string | number | boolean | null | undefined, { texto = true } = {}): string {
  if (v == null) return '';
  let s = String(v);
  if (texto && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

// csvDeLista() arma el CSV (filas en orden de llegada, con su posición).
export function csvDeLista(filas: Waitlist[]): string {
  const lineas = [COLUMNAS_CSV.join(',')];
  filas.forEach((f, i) => {
    lineas.push(
      [
        celda(i + 1),
        celda(f.nombre),
        celda(f.email),
        // El número ya viene validado (+ y dígitos): se deja tal cual para poder usarlo.
        celda(f.whatsapp, { texto: false }),
        celda(f.perfil),
        celda(f.consentimientoEmail ? 'si' : 'no'),
        celda(f.consentimientoWhatsapp ? 'si' : 'no'),
        celda(f.fuente),
        celda(f.utmSource),
        celda(f.utmMedium),
        celda(f.utmCampaign),
        celda(f.utmContent),
        celda(f.utmTerm),
        celda(f.createdAt.toISOString()),
      ].join(','),
    );
  });
  return lineas.join('\r\n') + '\r\n';
}
