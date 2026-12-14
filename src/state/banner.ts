/* =========================================================
   ORGAAA · BANNER DE ORGA EN HOY ("✳ Orga puso «…» en Trabajo")
   Cuando Orga crea una tarea sola desde WhatsApp, Hoy muestra un banner chico para corregirla en
   un toque: cambiar el workspace, elegir el día o cerrarlo con "Listo". No bloquea nada.
   Estas acciones solo cambian el estado; la sincronización (diff.ts) las manda a la base.
   ========================================================= */
import { diasEntre, etiquetaDia, hoyEn, sumarDias } from '@/server/tareas/fechas';
import { zonaCuenta } from './modo';
import { S, setS } from './store';
import type { AppState, Task } from './types';
import { toast } from './ui';

const hoyDeCuenta = () => hoyEn(zonaCuenta());

// tareaDelBanner() = la tarea más nueva que Orga creó y cuyo banner sigue abierto (y cuántas hay).
export function tareaDelBanner(s: AppState = S()): { t: Task | null; total: number } {
  const abiertas = s.tasks.filter((t) => t.banner && !t.done);
  return { t: abiertas[abiertas.length - 1] ?? null, total: abiertas.length };
}

// resuelta() saca un item de "lo que falta"; si no queda nada, deja de estar "Por revisar".
function resuelta(t: Task, item: string): void {
  const falta = t.falta ?? [];
  if (!falta.includes(item)) return;
  t.falta = falta.filter((f) => f !== item);
  if (!t.falta.length) t.revisar = false;
}

// bannerWs() cambia el workspace de la tarea desde el banner.
export function bannerWs(id: string, ws: string | null): void {
  setS((d) => {
    const t = d.tasks.find((x) => x.id === id);
    if (!t) return;
    t.ws = ws;
    resuelta(t, 'workspace');
  });
}

// bannerDia() pone la tarea en un día (AAAA-MM-DD): hoy la trae a Hoy; otro día la deja en Semana.
export function bannerDia(id: string, fecha: string, hoy: string = hoyDeCuenta()): void {
  const dia = Math.max(0, diasEntre(hoy, fecha));
  setS((d) => {
    const t = d.tasks.find((x) => x.id === id);
    if (!t) return;
    t.plannedFor = dia ? fecha : hoy;
    t.day = dia;
    t.due = etiquetaDia(t.plannedFor, hoy);
    t.moved = false;
    t.luego = dia > 0;
    resuelta(t, 'fecha');
  });
  toast(dia ? `Para ${etiquetaDia(fecha, hoy) === 'Mañana' ? 'mañana' : 'el ' + nombreDia(fecha, hoy)}` : 'En Hoy');
}

// bannerListo() cierra el banner (y la tarea deja de estar "Por revisar").
export function bannerListo(id: string): void {
  setS((d) => {
    const t = d.tasks.find((x) => x.id === id);
    if (!t) return;
    t.banner = false;
    t.revisar = false;
  });
}

const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// nombreDia() = "viernes" si es esta semana, "20/12" si es más adelante.
export function nombreDia(fecha: string, hoy: string = hoyDeCuenta()): string {
  const n = diasEntre(hoy, fecha);
  if (n === 0) return 'hoy';
  if (n === 1) return 'mañana';
  const [y, m, d] = fecha.split('-').map(Number);
  if (n > 1 && n < 7) return NOMBRES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${d}/${m}`;
}

// opcionesDia() = [Hoy] [Mañana] [Vie]: el tercero es el próximo viernes (o el lunes si hoy es jueves o viernes).
export function opcionesDia(hoy: string = hoyDeCuenta()): { fecha: string; label: string }[] {
  const [y, m, d] = hoy.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const aViernes = (5 - dow + 7) % 7;
  const tercero = aViernes >= 2 ? sumarDias(hoy, aViernes) : sumarDias(hoy, (1 - dow + 7) % 7 || 7);
  return [
    { fecha: hoy, label: 'Hoy' },
    { fecha: sumarDias(hoy, 1), label: 'Mañana' },
    { fecha: tercero, label: etiquetaDia(tercero, hoy) },
  ];
}
