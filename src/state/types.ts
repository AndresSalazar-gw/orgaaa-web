/* =========================================================
   ORGAAA · TIPOS DEL ESTADO
   La forma de S (lo que se guarda en localStorage con la clave 'orgaaa_web_v1').
   Es la MISMA forma que tenía la versión sin React, para que las demos guardadas sigan cargando.
   ========================================================= */

// Fuentes de donde llegan las tareas.
export type SrcKey = 'wa' | 'slack' | 'gcal' | 'notion' | 'gmail' | 'voz';

export interface Workspace {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  description?: string; // "¿De qué se trata?" (opcional): Orga lo usa para clasificar
  channels: string[];
  people: string[];
  keywords: string[];
  time: string[];
}

export interface Task {
  id: string;
  ws: string | null; // null = Orga no supo dónde va
  title: string;
  src: SrcKey;
  from: string;
  chat?: string;
  due: string;
  day: number; // días desde hoy (0 hoy, 1 mañana…)
  prio: number;
  ord: number;
  min: number;
  start: string; // primer paso para empezar
  done?: boolean;
  moved?: boolean; // pasada a mañana
  plannedFor?: string; // solo con cuenta real: día planeado (AAAA-MM-DD en su zona horaria)
  inboundId?: string; // solo con cuenta real: mensaje de "Te escribieron" del que salió
  // Solo las que Orga creó sola desde un mensaje de WhatsApp (IA):
  ai?: boolean;
  banner?: boolean; // el banner "Orga puso… en…" sigue abierto en Hoy
  revisar?: boolean; // "Por revisar"
  falta?: string[]; // lo que no quedó claro: fecha | workspace | detalle
  luego?: boolean; // Orga la anotó para otro día: no va en Hoy hasta ese día (está en Semana)
  [k: string]: unknown;
}

export interface InboxMsg {
  id: string;
  src: SrcKey;
  from: string;
  chat: string;
  time: string;
  gist: string;
  taskId: string | null;
  reading?: boolean;
  fresh?: boolean;
}

export interface CalEvent {
  d: number;
  t: string;
  title: string;
  src: SrcKey;
  ws: string;
}

export interface ChatMsg {
  who: 'yo' | 'orga';
  text: string;
  voz?: boolean;
  [k: string]: unknown; // borradores, chips, etc. (ver views de Orga)
}

export interface Reminder {
  id: string;
  titulo: string;
  cuando: number;
  avisado: boolean;
}

export interface NewWorkspaceDraft {
  step?: number;
  name: string;
  type: string;
  color: string;
  description?: string;
  channels: string[];
  people: string[];
  keywords: string[];
  time: string[];
  [k: string]: unknown;
}

export interface Profile {
  name: string;
  email: string;
  rubro: string;
  uso: string[];
  apps: string[];
  fuente: string;
}

export interface Focus {
  id: string;
  start: number;
  dur: number;
}

export interface AppState {
  v: 1;
  authed: boolean;
  onboarded: boolean;
  introI: number;
  pfI: number;
  profile: Profile;
  ws: string;
  view: 'cards' | 'kanban' | 'libreta' | string;
  acctOpen: boolean;
  nw: NewWorkspaceDraft | null;
  out: string;
  digest: string;
  calDay: number;
  recapI: number;
  showMore: boolean;
  closed: number;
  simIdx: number;
  focus: Focus | null;
  workspaces: Workspace[];
  sources: Record<string, boolean>;
  picks: Record<string, string[]>;
  hist: { done: string[]; missed: string[] };
  tasks: Task[];
  events: CalEvent[];
  inbox: InboxMsg[];
  // Mensajes reales de WhatsApp que ya pasaste a tarea: id del mensaje → id de la tarea (local).
  waTareas?: Record<string, string>;
  chat?: ChatMsg[];
  reminders?: Reminder[];
  bg?: string;
  brandOpt?: string;
  coachDone?: boolean;
  // Crear perfil: espacios sugeridos que la persona marcó (se crean al seguir).
  pfWs?: string[];
  [k: string]: unknown;
}
