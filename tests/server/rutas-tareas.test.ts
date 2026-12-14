// @vitest-environment node
/* Pruebas de las rutas /api/estado y /api/cambios: sesión de Clerk, límite de pedidos y errores.
   Clerk, la base y los repositorios se reemplazan por dobles: no hay red ni base real. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nuevoUuid } from '@/server/tareas/contrato';

const sesion = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: sesion.userId }),
  // user_bloqueado tiene un correo que no está en la lista de acceso.
  currentUser: async () => ({
    firstName: 'Sofía',
    primaryEmailAddress: {
      emailAddress: sesion.userId === 'user_bloqueado' ? 'curioso@gmail.com' : 'sofia@ejemplo.com',
      verification: { status: 'verified' },
    },
  }),
}));
// Acceso cerrado: solo entra el correo de la lista.
process.env.ORGA_CORREOS_PERMITIDOS = 'sofia@ejemplo.com';
vi.mock('@/server/db/client', () => ({ getDb: () => ({}), SinBaseError: class extends Error {} }));

// Repos de mentira compartidos por las rutas.
const mem = vi.hoisted(() => ({ existe: new Set<string>(), aplicadas: [] as unknown[], obtenerMe: 0 }));
vi.mock('@/server/tareas/repo', () => ({
  tareasRepoDrizzle: () => ({
    zonaDe: async (u: string) => (mem.existe.has(u) ? 'America/El_Salvador' : null),
    tareasPorIds: async () => [],
    workspacesPorIds: async () => [],
    workspacesDe: async () => [],
    eventosExistentes: async () => [],
    entrante: async () => null,
    guardar: async (_u: string, e: unknown[]) => void mem.aplicadas.push(...e),
    listarTareas: async () => [],
  }),
}));
vi.mock('@/server/users/me', async (orig) => {
  const real = await orig<typeof import('@/server/users/me')>();
  return {
    ...real,
    obtenerMe: async (_r: unknown, userId: string) => {
      mem.obtenerMe++;
      mem.existe.add(userId);
      return {
        creado: false,
        me: {
          user: { id: userId, email: '', name: 'Sofía', rubro: null, usos: [], apps: [], fuente: null, timezone: 'America/El_Salvador', onboardedAt: null },
          settings: { view: 'cards', bg: 'tinta', brandOpt: 'a', digestChannel: 'wa', digestTime: '7am', coachDone: false },
          workspaces: [],
        },
      };
    },
  };
});

const estado = await import('../../app/api/estado/route');
const cambios = await import('../../app/api/cambios/route');

const post = (body: unknown) =>
  cambios.POST(new Request('http://x/api/cambios', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }));
const opCrear = () => {
  const id = nuevoUuid();
  return {
    opId: nuevoUuid(),
    at: new Date().toISOString(),
    tipo: 'tarea.crear',
    tarea: { id, ws: null, title: 'Algo', src: 'voz', from: 'Vos', due: 'Hoy', plannedFor: '2026-12-17', prio: 2, ord: 1, min: 10, start: '' },
  };
};

beforeEach(() => {
  sesion.userId = null;
  mem.aplicadas = [];
});

describe('GET /api/estado', () => {
  it('sin sesión responde 401 y no toca la base', async () => {
    const n = mem.obtenerMe;
    const r = await estado.GET();
    expect(r.status).toBe(401);
    expect(mem.obtenerMe).toBe(n);
  });

  it('con sesión pero fuera de la lista de acceso responde 403 y no toca la base', async () => {
    const n = mem.obtenerMe;
    sesion.userId = 'user_bloqueado';
    const r = await estado.GET();
    expect(r.status).toBe(403);
    expect((await r.json()).espera).toBe(true);
    expect((await post({ ops: [opCrear()] })).status).toBe(403);
    expect(mem.obtenerMe).toBe(n);
  });

  it('con sesión devuelve perfil, tareas y "hoy" en su zona, sin caché', async () => {
    sesion.userId = 'user_estado';
    const r = await estado.GET();
    expect(r.status).toBe(200);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
    const d = await r.json();
    expect(d.user.id).toBe('user_estado');
    expect(d.tareas).toEqual([]);
    expect(d.hoy).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('frena a un usuario que pide demasiado (429) sin frenar a otro', async () => {
    sesion.userId = 'user_apurado';
    let ultimo = 200;
    for (let i = 0; i < 61; i++) ultimo = (await estado.GET()).status;
    expect(ultimo).toBe(429);
    sesion.userId = 'user_tranquilo';
    expect((await estado.GET()).status).toBe(200);
  });
});

describe('POST /api/cambios', () => {
  it('sin sesión responde 401', async () => {
    expect((await post({ ops: [opCrear()] })).status).toBe(401);
  });

  it('rechaza cuerpos inválidos o lotes demasiado grandes (400)', async () => {
    sesion.userId = 'user_cambios';
    mem.existe.add('user_cambios');
    expect((await post('no es json')).status).toBe(400);
    expect((await post({ ops: [] })).status).toBe(400);
    expect((await post({ ops: Array.from({ length: 51 }, opCrear) })).status).toBe(400);
  });

  it('aplica las operaciones y devuelve el resultado de cada una', async () => {
    sesion.userId = 'user_cambios';
    mem.existe.add('user_cambios');
    const o = opCrear();
    const r = await post({ ops: [o] });
    expect(r.status).toBe(200);
    expect((await r.json()).resultados).toEqual([{ opId: o.opId, estado: 'ok' }]);
    expect(mem.aplicadas.map((e) => (e as { t: string }).t)).toEqual(['tarea.insertar', 'evento']);
  });

  it('si el usuario todavía no está en la base, lo crea y aplica igual', async () => {
    sesion.userId = 'user_recien_llegado';
    const n = mem.obtenerMe;
    const r = await post({ ops: [opCrear()] });
    expect(r.status).toBe(200);
    expect(mem.obtenerMe).toBe(n + 1);
  });

  it('frena con 429 a partir del pedido 121 en un minuto', async () => {
    sesion.userId = 'user_bucle';
    mem.existe.add('user_bucle');
    let ultimo = 200;
    for (let i = 0; i < 121; i++) ultimo = (await post({ ops: [opCrear()] })).status;
    expect(ultimo).toBe(429);
  });
});
