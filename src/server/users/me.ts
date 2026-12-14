/* =========================================================
   ORGAAA · "YO" (perfil + preferencias + workspaces del usuario)
   Lógica pura: no sabe de Next.js ni de Drizzle. Habla con la base a través de un MeRepo
   (la versión real está en me-repo.ts; los tests usan una en memoria).
   Se puede llevar tal cual a un servicio de Nest.
   ========================================================= */
import type { NewUser, User, UserSettings, Workspace, WorkspaceRule } from '../db/schema';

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
}

// Lo que devuelve GET /api/me.
export type MeWorkspace = {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  description: string;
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
  // Una cuenta nueva arranca SIN workspaces (solo "Todo"): son opcionales y se crean en el
  // onboarding o desde "Nuevo workspace".
  const [ws, reglas] = await Promise.all([repo.listarWorkspaces(userId), repo.listarReglas(userId)]);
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
          description: w.description ?? '',
          position: w.position,
          channels: de('channel'),
          people: de('person'),
          keywords: de('keyword'),
          time: de('time'),
        };
      }),
  };
}
