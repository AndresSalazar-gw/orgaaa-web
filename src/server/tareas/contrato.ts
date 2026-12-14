/* =========================================================
   ORGAAA · CONTRATO DE SINCRONIZACIÓN (app ⇄ servidor)
   La app no manda "el estado entero": manda OPERACIONES chicas (crear tarea, cerrarla, pasarla a
   mañana…). Cada una trae su opId (UUID) y la hora exacta en que pasó (at).
   - opId hace que reintentar sea seguro: el servidor guarda el evento con ese id y, si llega dos
     veces, la segunda se ignora.
   - Solo tipos y validaciones puras: lo importan el servidor y el navegador (sin Node, sin Next).
   ========================================================= */

export type SrcApi = 'wa' | 'slack' | 'gcal' | 'notion' | 'gmail' | 'voz';
export const SRCS: readonly SrcApi[] = ['wa', 'slack', 'gcal', 'notion', 'gmail', 'voz'];

// Una tarea como la manda la app al crearla.
export type TareaNueva = {
  id: string; // UUID generado en el navegador (así la pantalla no espera al servidor)
  ws: string | null;
  title: string;
  src: SrcApi;
  from: string;
  chat?: string | null;
  due: string; // etiqueta que vio la persona ("Hoy", "Vie", "antes del 20")
  plannedFor: string; // AAAA-MM-DD en la zona de la persona
  prio: number;
  ord: number;
  min: number;
  start: string; // primer paso
  inboundId?: string | null; // mensaje de "Te escribieron" del que salió
};

export type WorkspaceNuevo = {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  description?: string; // "¿De qué se trata?" (opcional)
  channels: string[];
  people: string[];
  keywords: string[];
  time: string[];
};

export type Reglas = Pick<WorkspaceNuevo, 'channels' | 'people' | 'keywords' | 'time'>;

export type PerfilApi = { name: string; rubro: string; usos: string[]; apps: string[]; fuente: string };

type Base = { opId: string; at: string };
export type Op = Base &
  (
    | { tipo: 'tarea.crear'; tarea: TareaNueva }
    // Cambios de texto o de workspace (evento "updated").
    | { tipo: 'tarea.editar'; id: string; cambios: { ws?: string | null; title?: string; start?: string; min?: number } }
    // Cambio de orden o prioridad (evento "reprioritized").
    | { tipo: 'tarea.ordenar'; id: string; prio: number; ord: number }
    | { tipo: 'tarea.cerrar'; id: string }
    | { tipo: 'tarea.reabrir'; id: string }
    | { tipo: 'tarea.manana'; id: string }
    | { tipo: 'tarea.hoy'; id: string }
    // Elegir el día de una tarea (banner de Orga: [Hoy] [Mañana] [Vie]). Resuelve "falta fecha".
    | { tipo: 'tarea.fecha'; id: string; fecha: string }
    // "Listo" en el banner de Orga: se cierra y la tarea deja de estar "Por revisar".
    | { tipo: 'tarea.sugerencia'; id: string }
    | { tipo: 'foco.empezar'; id: string; minutos: number }
    | { tipo: 'foco.terminar'; id: string; minutos: number; motivo: 'tiempo' | 'cerrada' | 'cortado' }
    | { tipo: 'ws.crear'; ws: WorkspaceNuevo }
    | { tipo: 'ws.reglas'; id: string; reglas: Reglas }
    | { tipo: 'ws.renombrar'; id: string; name: string; icon: string }
    // Eliminar = archivar: sus tareas quedan sin workspace (no se borran), cada una con su evento.
    | { tipo: 'ws.eliminar'; id: string }
    | { tipo: 'perfil'; perfil: PerfilApi; onboarded: boolean }
  );
export type TipoOp = Op['tipo'];

// Qué pasó con cada operación. La app saca de la cola todo lo que no sea un error de red.
export type ResultadoOp = {
  opId: string;
  estado: 'ok' | 'repetida' | 'invalida' | 'no_encontrada';
  // "→ tarea" de un mensaje que otro dispositivo ya había pasado a tarea: esta es la que vale.
  existente?: string;
};

export const MAX_OPS_POR_PEDIDO = 50;

/* ---------- lo que devuelve GET /api/estado ---------- */
export type TareaApi = {
  id: string;
  ws: string | null;
  title: string;
  src: SrcApi;
  from: string;
  chat: string | null;
  dueNote: string | null;
  plannedFor: string | null;
  status: 'open' | 'done' | 'moved';
  prio: number;
  ord: number;
  min: number;
  start: string;
  inboundId: string | null;
  // Solo las que creó Orga sola desde un mensaje (IA):
  ai?: boolean;
  banner?: boolean; // el banner de Hoy sigue abierto
  revisar?: boolean; // "Por revisar"
  falta?: string[]; // fecha | workspace | detalle
};

export type WorkspaceApi = WorkspaceNuevo & { position: number };

export type EstadoApi = {
  user: {
    id: string;
    email: string;
    name: string;
    rubro: string | null;
    usos: string[];
    apps: string[];
    fuente: string | null;
    timezone: string;
    onboardedAt: string | null;
  };
  settings: { view: string; bg: string; brandOpt: string; coachDone: boolean };
  workspaces: WorkspaceApi[];
  tareas: TareaApi[];
  hoy: string; // AAAA-MM-DD en la zona de la persona, según el servidor
};

/* ---------- validaciones puras ---------- */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const esUuid = (x: unknown): x is string => typeof x === 'string' && UUID.test(x);

// nuevoUuid() crea un UUID v4. Usa crypto.randomUUID si existe; si no (http en la red local
// del celular no es "contexto seguro"), lo arma con getRandomValues.
export function nuevoUuid(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    try {
      return c.randomUUID();
    } catch {}
  }
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
