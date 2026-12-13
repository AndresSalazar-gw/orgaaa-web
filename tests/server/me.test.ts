// @vitest-environment node
/* Pruebas de "yo" (src/server/users/me.ts) con un repositorio en memoria: no tocan la base real. */
import { describe, expect, it, vi } from 'vitest';
import type { User, UserSettings, Workspace, WorkspaceRule } from '@/server/db/schema';
import { obtenerMe, PREFERENCIAS_POR_DEFECTO, workspacesIniciales, type MeRepo } from '@/server/users/me';

// repoEnMemoria() imita a la base: guarda filas en listas y aplica los mismos "default".
function repoEnMemoria(inicial: { ws?: Workspace[]; reglas?: WorkspaceRule[] } = {}) {
  const usuarios = new Map<string, User>();
  const prefs = new Map<string, UserSettings>();
  const ws = inicial.ws ?? [];
  const reglas = inicial.reglas ?? [];
  const llamadas = { crearUsuario: 0, crearPreferencias: 0, crearWorkspacesIniciales: 0 };
  const repo: MeRepo = {
    async buscarUsuario(id) {
      return usuarios.get(id) ?? null;
    },
    async crearUsuario(d) {
      llamadas.crearUsuario++;
      if (usuarios.has(d.id)) return; // como onConflictDoNothing
      const ahora = new Date();
      usuarios.set(d.id, {
        id: d.id,
        email: d.email ?? '',
        name: d.name ?? '',
        rubro: null,
        usos: [],
        apps: [],
        fuente: null,
        timezone: 'America/El_Salvador',
        onboardedAt: null,
        createdAt: ahora,
        updatedAt: ahora,
      });
    },
    async leerPreferencias(userId) {
      return prefs.get(userId) ?? null;
    },
    async crearPreferencias(userId) {
      llamadas.crearPreferencias++;
      if (prefs.has(userId)) return;
      prefs.set(userId, { userId, ...PREFERENCIAS_POR_DEFECTO, updatedAt: new Date() });
    },
    async listarWorkspaces(userId) {
      return ws.filter((w) => w.userId === userId);
    },
    async listarReglas(userId) {
      return reglas.filter((r) => r.userId === userId);
    },
    async crearWorkspacesIniciales(userId, filas) {
      llamadas.crearWorkspacesIniciales++;
      for (const w of filas) {
        if (ws.some((x) => x.id === w.id)) continue; // como onConflictDoNothing
        const f = new Date();
        ws.push({ id: w.id, userId, teamId: null, name: w.name, icon: w.icon, color: w.color, type: w.type, position: w.position, archivedAt: null, createdAt: f, updatedAt: f });
        for (const k of w.keywords) reglas.push(regla(w.id, userId, 'keyword', k));
      }
    },
  };
  return { repo, usuarios, prefs, llamadas };
}

const identidad = { id: 'user_123', email: 'sofia@ejemplo.com', name: 'Sofía' };

// ws() arma una fila de workspace de prueba.
function ws(id: string, userId: string, extra: Partial<Workspace> = {}): Workspace {
  const f = new Date('2026-12-01T12:00:00Z');
  return { id, userId, teamId: null, name: id, icon: id[0].toUpperCase(), color: '#EF7A35', type: 'Personal', position: 0, archivedAt: null, createdAt: f, updatedAt: f, ...extra };
}
function regla(workspaceId: string, userId: string, kind: WorkspaceRule['kind'], value: string): WorkspaceRule {
  return { id: workspaceId + kind + value, workspaceId, userId, kind, value, weight: 1, createdAt: new Date() };
}

describe('obtenerMe', () => {
  it('crea el usuario la primera vez, con sus preferencias por defecto', async () => {
    const { repo, usuarios } = repoEnMemoria();
    const pedir = vi.fn(async () => identidad);
    const { me, creado } = await obtenerMe(repo, 'user_123', pedir);
    expect(creado).toBe(true);
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(usuarios.get('user_123')?.email).toBe('sofia@ejemplo.com');
    expect(me.user).toMatchObject({ id: 'user_123', name: 'Sofía', timezone: 'America/El_Salvador', onboardedAt: null });
    expect(me.settings).toEqual({ ...PREFERENCIAS_POR_DEFECTO });
    // Arranca con La U, Trabajo y Personal: nunca con los datos de la demo.
    expect(me.workspaces.map((w) => w.name)).toEqual(['La U', 'Trabajo', 'Personal']);
    expect(me.workspaces.every((w) => w.people.length === 0 && w.channels.length === 0)).toBe(true);
    expect(JSON.stringify(me)).not.toContain('Graciela');
  });

  it('los workspaces iniciales tienen ids fijos por usuario y no se duplican', async () => {
    expect(workspacesIniciales('user_123').map((w) => w.id)).toEqual(workspacesIniciales('user_123').map((w) => w.id));
    expect(workspacesIniciales('user_123')[0].id).not.toBe(workspacesIniciales('user_otro')[0].id);
    const { repo, llamadas } = repoEnMemoria();
    await obtenerMe(repo, 'user_123', async () => identidad);
    const { me } = await obtenerMe(repo, 'user_123', async () => identidad);
    expect(me.workspaces).toHaveLength(3);
    expect(llamadas.crearWorkspacesIniciales).toBe(1);
  });

  it('la segunda vez no lo vuelve a crear ni le pregunta a Clerk', async () => {
    const { repo, llamadas } = repoEnMemoria();
    await obtenerMe(repo, 'user_123', async () => identidad);
    const pedir = vi.fn(async () => identidad);
    const { creado } = await obtenerMe(repo, 'user_123', pedir);
    expect(creado).toBe(false);
    expect(pedir).not.toHaveBeenCalled();
    expect(llamadas.crearUsuario).toBe(1);
    expect(llamadas.crearPreferencias).toBe(1);
  });

  it('si el usuario existe pero le faltan las preferencias, se las crea', async () => {
    const { repo, prefs } = repoEnMemoria();
    await obtenerMe(repo, 'user_123', async () => identidad);
    prefs.clear();
    const { me } = await obtenerMe(repo, 'user_123', async () => identidad);
    expect(me.settings.view).toBe('cards');
    expect(prefs.has('user_123')).toBe(true);
  });

  it('devuelve solo los workspaces de esa persona, sin archivados, en orden y con sus reglas agrupadas', async () => {
    const { repo } = repoEnMemoria({
      ws: [
        ws('trabajo', 'user_123', { position: 1 }),
        ws('la-u', 'user_123', { position: 0 }),
        ws('viejo', 'user_123', { position: 2, archivedAt: new Date() }),
        ws('ajeno', 'user_otro', { position: 0 }),
      ],
      reglas: [
        regla('la-u', 'user_123', 'channel', 'Aula virtual'),
        regla('la-u', 'user_123', 'person', 'Graciela'),
        regla('la-u', 'user_123', 'keyword', 'parcial'),
        regla('trabajo', 'user_123', 'time', 'Mañanas'),
        regla('ajeno', 'user_otro', 'keyword', 'secreto'),
      ],
    });
    const { me } = await obtenerMe(repo, 'user_123', async () => identidad);
    expect(me.workspaces.map((w) => w.id)).toEqual(['la-u', 'trabajo']);
    expect(me.workspaces[0]).toMatchObject({ channels: ['Aula virtual'], people: ['Graciela'], keywords: ['parcial'], time: [] });
    expect(me.workspaces[1].time).toEqual(['Mañanas']);
    expect(JSON.stringify(me)).not.toContain('secreto');
  });
});
