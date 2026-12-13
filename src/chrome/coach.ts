import { go, closeAll } from '@/lib/routes';
import { setS } from '@/state/store';
import { setUI, UI } from '@/state/ui';

// Pasos del mini tutorial: [data-coach, título, texto]. Escritorio y celular usan el mismo atributo.
export const COACH = [
  ['nav-hoy', 'Hoy', 'Tu día ordenado. Lo primero, arriba.'],
  ['tabs', 'Hoy o Semana', 'Cambiá entre tu día y tu calendario.'],
  ['seg', 'Vistas', 'Tarjetas, Kanban o Libreta. Como te guste.'],
  ['hero', 'Ahora', 'Lo que va primero y cómo empezarlo. La flecha arranca el foco con el tiempo de la tarea.'],
  ['rail-panel', 'Te escribieron', 'Lo que llega por WhatsApp, Slack o Calendar. Orga ya lo leyó.'],
  [
    'orga-btn',
    'Hey Orga',
    'Tu chat con Orga. Preguntale qué tenés o contale tus pendientes, escribiendo o hablando. Atajo ⌘K.',
  ],
  ['wslist', 'Workspaces', 'La U, Trabajo, Personal. Orga decide dónde va cada cosa.'],
  ['me', 'Cuenta', 'Resumen diario, progreso, Recap y conexiones.'],
] as const;

export type CoachKey = (typeof COACH)[number][0];

// visibleCoach() devuelve el primer [data-coach] que SÍ se ve (mide su tamaño).
export function visibleCoach(key: string): Element | undefined {
  return [...document.querySelectorAll(`[data-coach="${key}"]`)].find((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none';
  });
}

// coachStart() arranca el tutorial desde el paso 1, en la pantalla Hoy.
export function coachStart() {
  setS((s) => {
    s.view = 'cards';
    s.coachDone = false;
  });
  if (UI().route !== 'hoy') go('hoy');
  else closeAll();
  setUI((u) => {
    u.coachI = 0;
  });
}

// coachEnd() termina el tutorial y lo marca como visto para que no salga otra vez.
export function coachEnd() {
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
  setUI((u) => {
    u.coachI = -1;
  });
  setS((s) => {
    s.coachDone = true;
  });
}

// coachNext() pasa al siguiente paso (el overlay salta los que no se ven).
export function coachNext() {
  setUI((u) => {
    u.coachI += 1;
  });
}
