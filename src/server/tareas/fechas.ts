/* =========================================================
   ORGAAA · FECHAS CON ZONA HORARIA
   "Hoy" y "mañana" dependen de dónde está la persona, no del servidor (Vercel corre en UTC).
   Las fechas de día se manejan como texto AAAA-MM-DD (igual que la columna date de Postgres).
   Sin dependencias: usa Intl, que existe en Node y en el navegador. Lo usan el servidor y la app.
   ========================================================= */

// Zona horaria de todas las cuentas por ahora (es el default de users.timezone).
export const ZONA_POR_DEFECTO = 'America/El_Salvador';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// esFecha() dice si un texto es una fecha AAAA-MM-DD válida.
export function esFecha(x: unknown): x is string {
  if (typeof x !== 'string' || !FECHA.test(x)) return false;
  const [y, m, d] = x.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d));
  return f.getUTCFullYear() === y && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
}

// zonaValida() devuelve la zona si Intl la conoce; si no, la de por defecto.
export function zonaValida(tz: string | null | undefined): string {
  if (!tz) return ZONA_POR_DEFECTO;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    return tz;
  } catch {
    return ZONA_POR_DEFECTO;
  }
}

// hoyEn() = la fecha (AAAA-MM-DD) que marca el calendario en esa zona en ese instante.
export function hoyEn(tz: string, ahora: Date = new Date()): string {
  // en-CA formatea como 2026-12-17.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaValida(tz),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ahora);
}

// sumarDias() suma (o resta) días a una fecha AAAA-MM-DD.
export function sumarDias(fecha: string, n: number): string {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

// diasEntre() = cuántos días van de a hasta b (negativo si b es antes).
export function diasEntre(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

// instanteEn() = el momento real (UTC) de una fecha AAAA-MM-DD y hora HH:MM vistas en esa zona.
// Ej.: ('2026-12-18', '17:00', 'America/El_Salvador') → 2026-12-18T23:00:00Z.
export function instanteEn(fecha: string, hora: string, tz: string): Date {
  const [y, m, d] = fecha.split('-').map(Number);
  const [h, mi] = hora.split(':').map(Number);
  const comoUtc = Date.UTC(y, m - 1, d, h, mi);
  // Diferencia entre la zona y UTC en ese momento (se calcula dos veces por los cambios de horario).
  const desfase = (t: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: zonaValida(tz),
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
        .formatToParts(new Date(t))
        .map((x) => [x.type, x.value]),
    );
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - t;
  };
  const t1 = comoUtc - desfase(comoUtc);
  return new Date(comoUtc - desfase(t1));
}

// diaSemana() = 0 domingo … 6 sábado, de una fecha AAAA-MM-DD.
export function diaSemana(fecha: string): number {
  const [y, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// etiquetaDia() es la etiqueta corta que muestra la app: "Hoy", "Mañana", "Vie" o "20/12".
export function etiquetaDia(fecha: string, hoy: string): string {
  const n = diasEntre(hoy, fecha);
  if (n <= 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  const [y, m, d] = fecha.split('-').map(Number);
  if (n < 7) return DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${d}/${m}`;
}

// Etiquetas que dependen del día en que se dijeron: no se guardan como nota fija
// (si no, una tarea "Hoy" seguiría diciendo "Hoy" la semana que viene).
const RELATIVAS = new Set(['hoy', 'mañana', 'esta semana', '']);
export const esEtiquetaRelativa = (t: string) => RELATIVAS.has(t.trim().toLowerCase());
