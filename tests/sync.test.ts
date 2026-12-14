/* Pruebas de la capa de datos del navegador: diff → operaciones, mezcla con la base y el motor de
   sincronización (cola, reintento, demo sin servidor). fetch es un doble: no hay red. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seed } from '@/lib/data';
import type { EstadoApi, Op, TareaApi } from '@/server/tareas/contrato';
import { nuevoUuid } from '@/server/tareas/contrato';
import { done, focus, move, sim, undo, unmove } from '@/state/actions';
import { estadoVacio, mezclar, pendientesDe, tareaDesdeApi } from '@/state/cuenta';
import { diffEstados } from '@/state/diff';
import { openT } from '@/lib/core';
import { eliminarWs, renombrarWs } from '@/screens/cuenta/actions';
import { bannerDia, bannerListo, bannerWs, opcionesDia, tareaDelBanner } from '@/state/banner';
import { cuentaActiva } from '@/state/modo';
import { resetS, S, setS } from '@/state/store';
import { colaPendiente, refrescar, sincronizarSesion } from '@/state/sync';
import type { AppState, Task } from '@/state/types';

const HOY = '2026-12-17';
const ctx = () => ({ ahora: Date.parse('2026-12-17T15:00:00Z'), hoy: HOY, nuevoId: nuevoUuid });

function tarea(extra: Partial<Task> = {}): Task {
  return { id: nuevoUuid(), ws: null, title: 'Leer cap. 3', src: 'voz', from: 'Vos', due: 'Hoy', day: 0, prio: 2, ord: 1, min: 15, start: 'Abrí el PDF', ...extra };
}
function cuentaCon(tasks: Task[]): AppState {
  return { ...estadoVacio(true), tasks };
}
const tipos = (ops: Op[]) => ops.map((o) => o.tipo);

/* ---------- diff ---------- */
describe('diffEstados', () => {
  it('tarea nueva → crear (con su día real)', () => {
    const t = tarea({ day: 2 });
    const ops = diffEstados(cuentaCon([]), cuentaCon([t]), ctx());
    expect(tipos(ops)).toEqual(['tarea.crear']);
    expect((ops[0] as Extract<Op, { tipo: 'tarea.crear' }>).tarea.plannedFor).toBe('2026-12-19');
  });

  it('hecha, deshecha, a mañana, a hoy, reordenada y movida de workspace', () => {
    const t = tarea();
    const a = cuentaCon([t]);
    expect(tipos(diffEstados(a, cuentaCon([{ ...t, done: true }]), ctx()))).toEqual(['tarea.cerrar']);
    expect(tipos(diffEstados(cuentaCon([{ ...t, done: true }]), a, ctx()))).toEqual(['tarea.reabrir']);
    expect(tipos(diffEstados(a, cuentaCon([{ ...t, moved: true }]), ctx()))).toEqual(['tarea.manana']);
    expect(tipos(diffEstados(cuentaCon([{ ...t, moved: true }]), a, ctx()))).toEqual(['tarea.hoy']);
    expect(tipos(diffEstados(a, cuentaCon([{ ...t, ord: 0, prio: 1 }]), ctx()))).toEqual(['tarea.ordenar']);
    expect(tipos(diffEstados(a, cuentaCon([{ ...t, start: 'Otro paso' }]), ctx()))).toEqual(['tarea.editar']);
  });

  it('banner de Orga: otro día → tarea.fecha; "Listo" → tarea.sugerencia', () => {
    const t = tarea({ ai: true, banner: true, plannedFor: '2026-12-18', luego: true });
    const a = cuentaCon([t]);
    const ops = diffEstados(a, cuentaCon([{ ...t, plannedFor: HOY, luego: false }]), ctx());
    expect(tipos(ops)).toEqual(['tarea.fecha']);
    expect((ops[0] as Extract<Op, { tipo: 'tarea.fecha' }>).fecha).toBe(HOY);
    expect(tipos(diffEstados(a, cuentaCon([{ ...t, banner: false, revisar: false }]), ctx()))).toEqual(['tarea.sugerencia']);
  });

  it('cerrar una tarea que estaba en mañana no la manda "de vuelta a hoy"', () => {
    const t = tarea({ moved: true });
    expect(tipos(diffEstados(cuentaCon([t]), cuentaCon([{ ...t, moved: false, done: true }]), ctx()))).toEqual(['tarea.cerrar']);
  });

  it('foco: empezar y terminar (cortado, cerrada o por tiempo)', () => {
    const t = tarea();
    const ahora = ctx().ahora;
    const sin = cuentaCon([t]);
    const con = { ...sin, focus: { id: t.id, start: ahora - 60_000, dur: 600_000 } };
    expect(tipos(diffEstados(sin, con, ctx()))).toEqual(['foco.empezar']);
    const corte = diffEstados(con, sin, ctx())[0] as Extract<Op, { tipo: 'foco.terminar' }>;
    expect(corte).toMatchObject({ tipo: 'foco.terminar', minutos: 1, motivo: 'cortado' });
    const cerrada = diffEstados(con, cuentaCon([{ ...t, done: true }]), ctx());
    expect(cerrada.find((o) => o.tipo === 'foco.terminar')).toMatchObject({ motivo: 'cerrada' });
    const completo = { ...sin, focus: { id: t.id, start: ahora - 600_000, dur: 600_000 } };
    expect(diffEstados(completo, sin, ctx())[0]).toMatchObject({ motivo: 'tiempo', minutos: 10 });
  });

  it('workspace nuevo y reglas aprendidas', () => {
    const w = { id: nuevoUuid(), name: 'Tesis', icon: 'T', color: '#fff', type: 'La U', channels: [], people: [], keywords: [], time: [] };
    const a = { ...cuentaCon([]), workspaces: [] };
    const b = { ...a, workspaces: [w] };
    expect(tipos(diffEstados(a, b, ctx()))).toEqual(['ws.crear']);
    expect(tipos(diffEstados(b, { ...a, workspaces: [{ ...w, people: ['Graciela'] }] }, ctx()))).toEqual(['ws.reglas']);
  });

  it('perfil: cambios del onboarding', () => {
    const a = cuentaCon([]);
    const b = { ...a, profile: { ...a.profile, rubro: 'Diseño' }, onboarded: true };
    const [o] = diffEstados(a, b, ctx());
    expect(o).toMatchObject({ tipo: 'perfil', onboarded: true, perfil: { rubro: 'Diseño' } });
  });

  it('ignora ids de la demo (no son UUID) y cambios que no son datos', () => {
    const t = { ...tarea(), id: 't1' };
    expect(diffEstados(cuentaCon([]), cuentaCon([t]), ctx())).toEqual([]);
    const a = cuentaCon([]);
    expect(diffEstados(a, { ...a, view: 'kanban', showMore: true }, ctx())).toEqual([]);
  });
});

/* ---------- mezcla con la base ---------- */
function tareaApi(extra: Partial<TareaApi> = {}): TareaApi {
  return { id: nuevoUuid(), ws: null, title: 'De la base', src: 'wa', from: 'Diego', chat: null, dueNote: null, plannedFor: HOY, status: 'open', prio: 2, ord: 1, min: 15, start: '', inboundId: null, ...extra };
}
function estadoApi(tareas: TareaApi[], extra: Partial<EstadoApi> = {}): EstadoApi {
  return {
    user: { id: 'user_x', email: 'x@ejemplo.com', name: 'Sofía', rubro: 'Diseño', usos: [], apps: ['wa'], fuente: null, timezone: 'America/El_Salvador', onboardedAt: '2026-12-01T00:00:00Z' },
    settings: { view: 'cards', bg: 'tinta', brandOpt: 'a', coachDone: false },
    workspaces: [{ id: nuevoUuid(), name: 'La U', icon: 'U', color: '#7FB8FF', type: 'La U', position: 0, channels: [], people: [], keywords: ['parcial'], time: [] }],
    tareas,
    hoy: HOY,
    ...extra,
  };
}

describe('renombrar y eliminar workspace', () => {
  const W = { id: nuevoUuid(), name: 'Trabajo', icon: 'T', color: '#EF7A35', type: 'Trabajo', channels: [], people: [], keywords: [], time: [] };
  it('renombrar → ws.renombrar', () => {
    const a = { ...cuentaCon([]), workspaces: [W] };
    const ops = diffEstados(a, { ...a, workspaces: [{ ...W, name: 'Oficina', icon: 'O' }] }, ctx());
    expect(ops).toMatchObject([{ tipo: 'ws.renombrar', id: W.id, name: 'Oficina', icon: 'O' }]);
  });
  it('eliminar → solo ws.eliminar (el servidor deja las tareas sin workspace, sin un editar por cada una)', () => {
    const t = tarea({ ws: W.id });
    const a = { ...cuentaCon([t]), workspaces: [W] };
    const ops = diffEstados(a, { ...a, workspaces: [], tasks: [{ ...t, ws: null }] }, ctx());
    expect(tipos(ops)).toEqual(['ws.eliminar']);
  });
  it('eliminarWs: saca el workspace, sus tareas quedan sin workspace y "Todo" vuelve a estar elegido', () => {
    const t = tarea({ ws: W.id });
    setS(() => ({ ...cuentaCon([t, tarea()]), workspaces: [W], ws: W.id }));
    eliminarWs(W.id);
    expect(S().workspaces).toEqual([]);
    expect(S().tasks).toHaveLength(2);
    expect(S().tasks[0].ws).toBeNull();
    expect(S().ws).toBe('todo');
  });
  it('renombrarWs: no acepta vacío ni repetido; el ícono que era la inicial cambia', () => {
    const otro = { ...W, id: nuevoUuid(), name: 'Personal', icon: 'P' };
    setS(() => ({ ...cuentaCon([]), workspaces: [W, otro] }));
    expect(renombrarWs(W.id, '  ')).toBe(false);
    expect(renombrarWs(W.id, 'personal')).toBe(false);
    expect(renombrarWs(W.id, 'Oficina')).toBe(true);
    expect(S().workspaces[0]).toMatchObject({ name: 'Oficina', icon: 'O' });
  });
  it('mezclar: un workspace eliminado acá no vuelve mientras la base no confirma, y sus tareas van sin workspace', () => {
    const t = tarea({ ws: W.id });
    const local = { ...cuentaCon([{ ...t, ws: null }]), workspaces: [] };
    const cola = [{ opId: nuevoUuid(), at: '', tipo: 'ws.eliminar', id: W.id }] as Op[];
    const api: EstadoApi = {
      user: { id: 'u', email: '', name: '', rubro: null, usos: [], apps: [], fuente: null, timezone: 'America/El_Salvador', onboardedAt: '2026-12-01' },
      settings: { view: 'cards', bg: 'tinta', brandOpt: 'a', coachDone: true },
      workspaces: [{ ...W, position: 0 }],
      tareas: [{ id: t.id, ws: W.id, title: t.title, src: 'voz', from: 'Vos', chat: null, dueNote: null, plannedFor: HOY, status: 'open', prio: 2, ord: 1, min: 15, start: '', inboundId: null }],
      hoy: HOY,
    };
    const s = mezclar(local, api, pendientesDe(cola));
    expect(s.workspaces).toEqual([]);
    expect(s.tasks[0].ws).toBeNull();
  });
});

describe('tareas que creó Orga', () => {
  const api = (extra: Partial<TareaApi>): TareaApi => ({
    id: nuevoUuid(),
    ws: null,
    title: 'Entregar el informe',
    src: 'wa',
    from: 'Sofía',
    chat: 'WhatsApp',
    dueNote: null,
    plannedFor: HOY,
    status: 'open',
    prio: 2,
    ord: 50,
    min: 20,
    start: 'Abrí el doc',
    inboundId: null,
    ...extra,
  });
  it('para otro día: no va en Hoy (luego) pero sí en su día de Semana', () => {
    const t = tareaDesdeApi(api({ ai: true, banner: true, plannedFor: '2026-12-18' }), HOY);
    expect(t).toMatchObject({ ai: true, banner: true, luego: true, day: 1 });
    expect(t.moved).toBeFalsy();
    const s = cuentaCon([t]);
    setS(() => s);
    expect(openT(S())).toHaveLength(0);
  });
  it('para hoy: está en Hoy, con el banner abierto', () => {
    const t = tareaDesdeApi(api({ ai: true, banner: true, revisar: true, falta: ['fecha'] }), HOY);
    expect(t.luego).toBeUndefined();
    setS(() => cuentaCon([t]));
    expect(openT(S()).map((x) => x.id)).toEqual([t.id]);
    expect(tareaDelBanner(S()).t?.id).toBe(t.id);
  });
  it('bannerDia y bannerWs resuelven lo que falta; bannerListo cierra', () => {
    const t = tareaDesdeApi(api({ ai: true, banner: true, revisar: true, falta: ['fecha', 'workspace'], plannedFor: '2026-12-19' }), HOY);
    setS(() => cuentaCon([t]));
    bannerDia(t.id, HOY, HOY);
    expect(S().tasks[0]).toMatchObject({ plannedFor: HOY, day: 0, luego: false, due: 'Hoy', falta: ['workspace'], revisar: true });
    bannerWs(t.id, 'w');
    expect(S().tasks[0]).toMatchObject({ ws: 'w', falta: [], revisar: false });
    bannerListo(t.id);
    expect(S().tasks[0].banner).toBe(false);
    expect(tareaDelBanner(S()).t).toBeNull();
  });
  it('opciones de día: Hoy, Mañana y el próximo viernes (o lunes si ya es jueves)', () => {
    expect(opcionesDia('2026-12-13').map((o) => o.fecha)).toEqual(['2026-12-13', '2026-12-14', '2026-12-18']);
    expect(opcionesDia('2026-12-17').map((o) => o.fecha)).toEqual(['2026-12-17', '2026-12-18', '2026-12-21']);
  });
});

describe('mezclar', () => {
  it('la base manda: aparece lo de otro dispositivo y se ve completado lo que se cerró allá', () => {
    const t = tarea();
    const local = cuentaCon([t]);
    const s = mezclar(local, estadoApi([tareaApi({ id: t.id, status: 'done', title: t.title }), tareaApi({ title: 'Nueva del celular' })]), pendientesDe([]));
    expect(s.tasks.map((x) => x.title)).toEqual(['Leer cap. 3', 'Nueva del celular']);
    expect(s.tasks[0].done).toBe(true);
    expect(s.closed).toBe(1);
    expect(s.workspaces[0].name).toBe('La U');
  });

  it('lo que sigue en la cola gana (no rebota) y lo creado acá sin confirmar no desaparece', () => {
    const t = tarea();
    const nueva = tarea({ title: 'Recién creada' });
    const local = cuentaCon([{ ...t, done: true }, nueva]);
    const cola = [
      { opId: nuevoUuid(), at: '', tipo: 'tarea.cerrar', id: t.id },
      { opId: nuevoUuid(), at: '', tipo: 'tarea.crear', tarea: { id: nueva.id } },
    ] as unknown as Op[];
    const s = mezclar(local, estadoApi([tareaApi({ id: t.id, status: 'open' })]), pendientesDe(cola));
    expect(s.tasks.find((x) => x.id === t.id)?.done).toBe(true);
    expect(s.tasks.some((x) => x.id === nueva.id)).toBe(true);
  });

  it('una tarea pasada a mañana vuelve sola a Hoy al día siguiente', () => {
    const api = tareaApi({ status: 'moved', plannedFor: '2026-12-18' });
    expect(tareaDesdeApi(api, '2026-12-17')).toMatchObject({ moved: true, due: 'Mañana', day: 1 });
    const otroDia = tareaDesdeApi(api, '2026-12-18');
    expect(otroDia.moved).toBeUndefined();
    expect(otroDia).toMatchObject({ due: 'Hoy', day: 0 });
  });

  it('si la tarea en foco se cerró en otro dispositivo, se apaga el foco', () => {
    const t = tarea();
    const local = { ...cuentaCon([t]), focus: { id: t.id, start: Date.now(), dur: 600_000 } };
    expect(mezclar(local, estadoApi([tareaApi({ id: t.id, status: 'done' })]), pendientesDe([])).focus).toBeNull();
  });
});

/* ---------- motor de sincronización ---------- */
type Llamada = { url: string; body: { ops?: Op[] } | null };

describe('sincronización', () => {
  let llamadas: Llamada[] = [];
  let servidor: EstadoApi;
  let fallarCambios = 0;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date('2026-12-17T15:00:00Z'));
    localStorage.clear();
    llamadas = [];
    fallarCambios = 0;
    servidor = estadoApi([tareaApi({ title: 'Entregar avance' })]);
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : null;
      llamadas.push({ url, body });
      if (url === '/api/estado') return new Response(JSON.stringify(servidor), { status: 200 });
      if (url === '/api/cambios') {
        if (fallarCambios-- > 0) throw new TypeError('sin red');
        return new Response(JSON.stringify({ resultados: body.ops.map((o: Op) => ({ opId: o.opId, estado: 'ok' })) }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });
  });
  afterEach(async () => {
    await sincronizarSesion(null);
    resetS();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('en demo nunca llama al servidor', async () => {
    await sincronizarSesion(null);
    resetS();
    expect(cuentaActiva()).toBeNull();
    const id = S().tasks[0].id;
    done(id);
    await vi.advanceTimersByTimeAsync(700);
    undo(id);
    move(id);
    unmove(id);
    focus(id);
    sim();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(llamadas).toEqual([]);
    expect(localStorage.getItem('orgaaa_web_v1')).toContain('Pantallas del prototipo');
  });

  it('con cuenta: carga de la base (sin datos de demo), guarda cada acción y reintenta si falla la red', async () => {
    await sincronizarSesion('user_x', true);
    expect(cuentaActiva()).toBe('user_x');
    expect(S().tasks.map((t) => t.title)).toEqual(['Entregar avance']);
    expect(JSON.stringify(S())).not.toContain('Pantallas del prototipo');
    const id = S().tasks[0].id;

    // Completar: optimista al toque, y en la base después de la animación.
    fallarCambios = 1;
    done(id);
    await vi.advanceTimersByTimeAsync(700);
    expect(S().tasks[0].done).toBe(true);
    expect(colaPendiente().map((o) => o.tipo)).toEqual(['tarea.cerrar']);
    // La cola sobrevive a una recarga.
    expect(localStorage.getItem('orgaaa_cola_v1:user_x')).toContain('tarea.cerrar');
    // Primer intento sin red; a los 2 s se reintenta y queda confirmado.
    await vi.advanceTimersByTimeAsync(2_100);
    const envios = llamadas.filter((l) => l.url === '/api/cambios');
    expect(envios).toHaveLength(2);
    expect(envios[1].body?.ops?.[0]).toMatchObject({ tipo: 'tarea.cerrar', id });
    expect(colaPendiente()).toEqual([]);
    // La copia local de la cuenta va aparte de la demo.
    expect(localStorage.getItem('orgaaa_cuenta_v1:user_x')).toContain('Entregar avance');
  });

  it('una tarea creada acá lleva UUID y se manda; lo que cierra otro dispositivo aparece al releer', async () => {
    await sincronizarSesion('user_x', true);
    sim();
    await vi.advanceTimersByTimeAsync(1_700);
    const creada = S().tasks.find((t) => t.title !== 'Entregar avance')!;
    expect(creada.id).toMatch(/^[0-9a-f-]{36}$/);
    const ops = llamadas.filter((l) => l.url === '/api/cambios').flatMap((l) => l.body?.ops ?? []);
    expect(ops.map((o) => o.tipo)).toContain('tarea.crear');

    // "El celular" cerró la primera tarea.
    servidor = { ...servidor, tareas: servidor.tareas.map((t) => ({ ...t, status: 'done' as const })) };
    await refrescar();
    expect(S().tasks.find((t) => t.title === 'Entregar avance')?.done).toBe(true);
    // Lo que viene de la base no se reenvía.
    const antes = llamadas.filter((l) => l.url === '/api/cambios').length;
    await vi.advanceTimersByTimeAsync(100);
    expect(llamadas.filter((l) => l.url === '/api/cambios').length).toBe(antes);
  });

  it('al salir de la cuenta vuelve la demo guardada', async () => {
    resetS();
    setS((d) => void (d.profile.name = 'Demo'));
    await sincronizarSesion('user_x', true);
    expect(S().profile.name).toBe('Sofía');
    await sincronizarSesion(null);
    expect(S().profile.name).toBe('Demo');
    expect(S().tasks.some((t) => t.title === 'Pantallas del prototipo')).toBe(true);
  });

  it('cuenta nueva sin copia local: arranca vacía hasta que contesta la base', async () => {
    const s = estadoVacio(false);
    expect(s.tasks).toEqual([]);
    expect(s.workspaces).toEqual([]);
    expect(s.inbox).toEqual([]);
    expect(seed().tasks.length).toBeGreaterThan(0);
  });
});
