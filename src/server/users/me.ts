/* =========================================================
   ORGAAA · "YO" (perfil + preferencias + workspaces del usuario)
   Lógica pura: no sabe de Next.js ni de Drizzle. Habla con la base a través de un MeRepo
   (la versión real está en me-repo.ts; los tests usan una en memoria).
   Se puede llevar tal cual a un servicio de Nest.
   ========================================================= */
import type { NewUser, User, UserSettings, Workspace, WorkspaceRule } from '../db/schema';
import { uuidDe } from '../ids';

// Datos mínimos de la persona que vienen de Clerk (solo hacen falta la primera vez).
export type Identidad = { id: string; email: string; name: string };

// Preferencias por defecto de una cuenta nueva. Tienen que coincidir con los default del esquema
// (hay un test que lo controla).
export const PREFERENCIAS_POR_DEFECTO = {
  view: 'cards',
  bg: 'tinta',
  brandOpt: 'a',
  digestChannel: 'wa',
  digestTime: '7am',
  coachDone: false,
} as const;

// Workspaces con los que arranca una cuenta real (nunca los datos de la demo).
// Solo palabras clave genéricas, para que Orga pueda clasificar algo desde el primer día.
export const WORKSPACES_INICIALES = [
  { clave: 'u', name: 'La U', icon: 'U', color: '#7FB8FF', type: 'La U', keywords: ['parcial', 'profe', 'examen', 'ensayo', 'clase'] },
  { clave: 'trabajo', name: 'Trabajo', icon: 'T', color: '#EF7A35', type: 'Trabajo', keywords: ['cliente', 'reunión', 'cotización', 'informe'] },
  { clave: 'personal', name: 'Personal', icon: 'P', color: '#D8F35B', type: 'Personal', keywords: ['pagar', 'comprar', 'cumple', 'cita'] },
] as const;

export type WorkspaceInicial = {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  position: number;
  keywords: string[];
};

// workspacesIniciales() arma las filas para un usuario. El id sale de userId + clave: si dos
// dispositivos entran a la vez por primera vez, el segundo insert no duplica nada.
export function workspacesIniciales(userId: string): WorkspaceInicial[] {
  return WORKSPACES_INICIALES.map((w, i) => ({
    id: uuidDe(`${userId}:ws:${w.clave}`),
    name: w.name,
    icon: w.icon,
    color: w.color,
    type: w.type,
    position: i,
    keywords: [...w.keywords],
  }));
}

// Lo que necesita el servicio de la base.
export interface MeRepo {
  buscarUsuario(id: string): Promise<User | null>;
  // Crea el usuario si no existe (si ya existe, no hace nada).
  crearUsuario(datos: NewUser): Promise<void>;
  leerPreferencias(userId: string): Promise<UserSettings | null>;
  // Crea las preferencias por defecto si no existen (si ya existen, no hace nada).
  crearPreferencias(userId: string): Promise<void>;
  listarWorkspaces(userId: string): Promise<Workspace[]>;
  listarReglas(userId: string): Promise<WorkspaceRule[]>;
  // Crea los workspaces básicos con sus palabras clave (si ya existen esos ids, no hace nada).
  crearWorkspacesIniciales(userId: string, filas: WorkspaceInicial[]): Promise<void>;
}

// Lo que devuelve GET /api/me.
export type MeWorkspace = {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  position: number;
  // Las reglas agrupadas como las usa la app hoy (channels, people, keywords, time).
  channels: string[];
  people: string[];
  keywords: string[];
  time: string[];
};
export type Me = {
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
  settings: {
    view: string;
    bg: string;
    brandOpt: string;
    digestChannel: string;
    digestTime: string;
    coachDone: boolean;
  };
  workspaces: MeWorkspace[];
};

// obtenerMe() se asegura de que el usuario exista (lo crea la primera vez, con sus preferencias)
// y devuelve su perfil, preferencias y workspaces.
// pedirIdentidad() solo se llama si el usuario es nuevo (en la app real le pregunta a Clerk).
export async function obtenerMe(
  repo: MeRepo,
  userId: string,
  pedirIdentidad: () => Promise<Identidad>,
): Promise<{ me: Me; creado: boolean }> {
  let user = await repo.buscarUsuario(userId);
  let creado = false;
  if (!user) {
    const id = await pedirIdentidad();
    await repo.crearUsuario({ id: userId, email: id.email, name: id.name });
    user = await repo.buscarUsuario(userId);
    if (!user) throw new Error('No se pudo crear el usuario.');
    creado = true;
  }
  let prefs = await repo.leerPreferencias(userId);
  if (!prefs) {
    await repo.crearPreferencias(userId);
    prefs = await repo.leerPreferencias(userId);
  }
  let [ws, reglas] = await Promise.all([repo.listarWorkspaces(userId), repo.listarReglas(userId)]);
  // Cuenta sin ningún workspace (nueva, o creada antes de este cambio): arranca con La U, Trabajo y Personal.
  if (ws.length === 0) {
    await repo.crearWorkspacesIniciales(userId, workspacesIniciales(userId));
    [ws, reglas] = await Promise.all([repo.listarWorkspaces(userId), repo.listarReglas(userId)]);
  }
  return { me: armarMe(user, prefs, ws, reglas), creado };
}

// armarMe() convierte las filas de la base en la respuesta de la API.
export function armarMe(user: User, prefs: UserSettings | null, ws: Workspace[], reglas: WorkspaceRule[]): Me {
  const p = prefs ?? PREFERENCIAS_POR_DEFECTO;
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      rubro: user.rubro,
      usos: user.usos,
      apps: user.apps,
      fuente: user.fuente,
      timezone: user.timezone,
      onboardedAt: user.onboardedAt ? user.onboardedAt.toISOString() : null,
    },
    settings: {
      view: p.view,
      bg: p.bg,
      brandOpt: p.brandOpt,
      digestChannel: p.digestChannel,
      digestTime: p.digestTime,
      coachDone: p.coachDone,
    },
    // Sin los archivados, en el orden que eligió la persona.
    workspaces: ws
      .filter((w) => !w.archivedAt)
      .sort((a, b) => a.position - b.position || a.createdAt.getTime() - b.createdAt.getTime())
      .map((w) => {
        const de = (kind: WorkspaceRule['kind']) =>
          reglas.filter((r) => r.workspaceId === w.id && r.kind === kind).map((r) => r.value);
        return {
          id: w.id,
          name: w.name,
          icon: w.icon,
          color: w.color,
          type: w.type,
          position: w.position,
          channels: de('channel'),
          people: de('person'),
          keywords: de('keyword'),
          time: de('time'),
        };
      }),
  };
}
