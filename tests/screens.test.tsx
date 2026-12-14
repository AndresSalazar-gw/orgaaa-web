/* Prueba de humo: monta cada pantalla y cada capa con los datos de ejemplo y falla si algo explota. */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import type { ComponentType } from 'react';

// Router falso: guarda a dónde quiso ir cada pantalla.
const nav = vi.hoisted(() => ({ replaced: [] as string[] }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/hoy',
  useRouter: () => ({ push: () => {}, replace: (p: string) => nav.replaced.push(p) }),
}));

// Clerk falso: sin sesión y con métodos que no hacen nada (las pruebas no llaman a la red).
vi.mock('@clerk/nextjs', () => {
  const ok = async () => ({ error: null });
  const signIn = { status: null, sso: ok, emailCode: { sendCode: ok, verifyCode: ok }, finalize: ok };
  const signUp = { status: null, sso: ok, create: ok, verifications: { sendEmailCode: ok, verifyEmailCode: ok }, finalize: ok };
  return {
    useSignIn: () => ({ signIn, errors: {}, fetchStatus: 'idle' }),
    useSignUp: () => ({ signUp, errors: {}, fetchStatus: 'idle' }),
    useUser: () => ({ isLoaded: true, user: null }),
    useClerk: () => ({ signOut: ok, user: null }),
    HandleSSOCallback: () => null,
  };
});

import { replaceS, resetS, setS } from '@/state/store';
import { estadoVacio } from '@/state/cuenta';
import { setCuentaActiva } from '@/state/modo';
import { diaDeTarea, openT } from '@/lib/core';
import { pfEspacio, pfEspaciosCrear, pfEspaciosSaltar, sugerenciasEspacios, yaTiene } from '@/screens/entry/actions';
import { S } from '@/state/store';
import type { Task } from '@/state/types';
import { setUI } from '@/state/ui';
import type { RouteName } from '@/lib/routes';
import Shell from '@/chrome/Shell';
import Chrome from '@/chrome/Chrome';
import EntryLayout from '@/chrome/EntryLayout';
import Bienvenida from '@/screens/entry/Bienvenida';
import IniciarSesion from '@/screens/entry/IniciarSesion';
import Registro from '@/screens/entry/Registro';
import SsoCallback from '@/screens/entry/SsoCallback';
import ListaEspera from '@/screens/entry/ListaEspera';
import Intro from '@/screens/entry/Intro';
import CrearPerfil from '@/screens/entry/CrearPerfil';
import Hoy from '@/screens/daily/Hoy';
import Semana from '@/screens/daily/Semana';
import TaskDrawer from '@/screens/daily/TaskDrawer';
import Orga from '@/screens/orga/Orga';
import Cuenta from '@/screens/cuenta/Cuenta';
import NuevoWorkspace from '@/screens/cuenta/NuevoWorkspace';
import { addWs } from '@/screens/cuenta/actions';
import ConnectModal from '@/screens/cuenta/ConnectModal';
import ShareModal from '@/screens/cuenta/ShareModal';
import TourModal from '@/chrome/TourModal';
import Home from '@/screens/landing/Inicio';
import { done, focus, setView, sim } from '@/state/actions';

beforeAll(() => {
  // jsdom no trae estas APIs del navegador.
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  (SVGElement.prototype as unknown as { getTotalLength: () => number }).getTotalLength = () => 10;
  // ResizeObserver: los trazos se redibujan al cambiar de tamaño.
  globalThis.ResizeObserver ||= class { observe() {} unobserve() {} disconnect() {} } as never;
  window.matchMedia ||= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
});
afterEach(cleanup);

// Arranca como alguien que ya inició sesión y terminó el onboarding.
function loggedIn(route: RouteName) {
  resetS();
  setS((s) => {
    s.authed = true;
    s.onboarded = true;
    s.coachDone = true;
    s.nw = { step: 0, name: 'Tesis', type: 'Proyecto', color: '#FF6FCF', channels: [], people: [], keywords: [], time: [] };
  });
  setUI((u) => {
    u.hydrated = true;
    u.route = route;
  });
}

const entry: [RouteName, ComponentType][] = [
  ['bienvenida', Bienvenida],
  ['iniciar-sesion', IniciarSesion],
  ['registro', Registro],
  ['sso-callback', SsoCallback],
  ['intro', Intro],
  ['crear-perfil', CrearPerfil],
  ['lista-espera', ListaEspera],
];

// escribir() cambia el valor de un input como lo haría la persona (React escucha "input").
function escribir(input: HTMLInputElement, valor: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, valor);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('pantallas de entrada', () => {
  it.each(entry)('%s', (route, C) => {
    resetS();
    setUI((u) => void (u.route = route));
    const { container } = render(
      <EntryLayout>
        <C />
      </EntryLayout>,
    );
    expect(container.textContent?.length).toBeGreaterThan(0);
  });
});

const cuenta = ['cuenta', 'cuenta-menu', 'resumen', 'progreso', 'conexiones', 'widgets', 'plan', 'recap'] as const;

describe('pantallas de la app', () => {
  it.each(['cards', 'kanban', 'libreta'])('hoy · %s', (v) => {
    loggedIn('hoy');
    setView(v);
    const { container } = render(<Shell><Hoy /></Shell>);
    // La pestaña y el ítem de la barra lateral ahora se llaman "Hoy" (antes "Daily").
    expect(container.textContent).toContain('Hoy');
  });
  it('semana', () => {
    loggedIn('semana');
    render(<Shell><Semana /></Shell>);
  });
  it('orga', () => {
    loggedIn('orga');
    const { container } = render(<Shell><Orga /></Shell>);
    expect(container.querySelector('#chatIn')).not.toBeNull();
  });
  it.each(cuenta)('cuenta · %s', (pane) => {
    loggedIn(pane);
    render(<Shell><Cuenta pane={pane} /></Shell>);
  });
  it('nuevo-workspace', () => {
    loggedIn('nuevo-workspace');
    render(<Shell><NuevoWorkspace /></Shell>);
  });
  it('nuevo-workspace en 2 pasos: nombre + "¿De qué se trata?" → resumen → crea con descripción', () => {
    loggedIn('cuenta');
    act(() => addWs());
    const { container, getByLabelText, getByText } = render(<Shell><NuevoWorkspace /></Shell>);
    expect(container.textContent).toContain('1 de 2');
    expect(container.textContent).not.toContain('¿De dónde llegan');
    expect(container.textContent).not.toContain('son parte');
    expect(container.textContent).not.toContain('lo identifican');
    const desc = getByLabelText('¿De qué se trata?') as HTMLInputElement;
    expect(desc.placeholder).toBe('Ej: mi trabajo, artes y reels para clientes');
    escribir(getByLabelText('Nombre del workspace') as HTMLInputElement, 'Estudio');
    escribir(desc, 'artes y reels para clientes');
    act(() => getByText('Continuar').click());
    expect(container.textContent).toContain('2 de 2');
    expect(container.textContent).toContain('Orga ya sabe');
    expect(container.textContent).toContain('artes y reels para clientes');
    expect(container.textContent).toContain('Si Orga no está seguro, te pregunta. Cada vez que corregís, aprende.');
    const antes = S().workspaces.length;
    act(() => getByText('Crear workspace').click());
    const w = S().workspaces[antes];
    expect(w).toMatchObject({ name: 'Estudio', description: 'artes y reels para clientes', channels: [], people: [], time: [] });
  });
});

describe('capas', () => {
  it('detalle de tarea, conectar, compartir y recorrido', () => {
    loggedIn('hoy');
    render(<TaskDrawer id="t1" />);
    render(<TaskDrawer id="t1" learned="Diego" />);
    for (const k of ['wa', 'gcal', 'slack', 'notion', 'gmail']) render(<ConnectModal k={k} />);
    render(<ShareModal />);
    render(<TourModal />);
  });
  it('chrome con foco, isla y acciones', async () => {
    vi.useFakeTimers();
    loggedIn('hoy');
    render(
      <>
        <Chrome />
        <Shell><Hoy /></Shell>
      </>,
    );
    act(() => focus('t2'));
    act(() => sim());
    act(() => done('t1'));
    await act(async () => void vi.advanceTimersByTime(2500));
    vi.useRealTimers();
  });
});

// Cuenta real recién creada: sin tareas, sin mensajes ni calendario de ejemplo (y hasta sin workspaces
// mientras contesta el servidor). Ninguna pantalla puede explotar con eso.
describe('cuenta real vacía', () => {
  function vacia(route: RouteName, conWs: boolean) {
    resetS();
    const s = estadoVacio(true);
    replaceS({
      ...s,
      coachDone: true,
      workspaces: conWs ? [{ id: '00000000-0000-4000-8000-000000000001', name: 'La U', icon: 'U', color: '#7FB8FF', type: 'La U', channels: [], people: [], keywords: [], time: [] }] : [],
    });
    setUI((u) => {
      u.hydrated = true;
      u.route = route;
    });
  }
  it.each([true, false])('hoy, semana, orga y cuenta (con workspaces: %s)', (conWs) => {
    for (const v of ['cards', 'kanban', 'libreta']) {
      vacia('hoy', conWs);
      setView(v);
      render(<Shell><Hoy /></Shell>);
      cleanup();
    }
    vacia('semana', conWs);
    render(<Shell><Semana /></Shell>);
    cleanup();
    vacia('orga', conWs);
    render(<Shell><Orga /></Shell>);
    cleanup();
    for (const pane of cuenta) {
      vacia(pane, conWs);
      render(<Shell><Cuenta pane={pane} /></Shell>);
      cleanup();
    }
  });
});

/* ---------- workspaces opcionales ---------- */
const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
function sinWs(extra: Partial<Task> = {}): Task {
  return { id: ID(9), ws: null, title: 'Entregar el avance', src: 'voz', from: 'Vos', due: 'Hoy', day: 0, prio: 1, ord: 0, min: 25, start: 'Abrí el documento', ...extra };
}
function cuentaReal(tasks: Task[], conWs = false) {
  resetS();
  const s = estadoVacio(true);
  replaceS({
    ...s,
    coachDone: true,
    tasks,
    workspaces: conWs ? [{ id: ID(1), name: 'La U', icon: 'U', color: '#7FB8FF', type: 'La U', channels: [], people: [], keywords: ['avance'], time: [] }] : [],
  });
  setUI((u) => {
    u.hydrated = true;
    u.route = 'hoy';
  });
}

describe('tareas sin workspace = tareas normales', () => {
  it('cuentan como pendientes de hoy', () => {
    cuentaReal([sinWs()]);
    expect(openT().map((t) => t.title)).toEqual(['Entregar el avance']);
  });
  it.each(['cards', 'kanban', 'libreta'])('aparecen en %s, sin "¿Dónde va?" y sin "Todo cerrado"', (v) => {
    cuentaReal([sinWs()]);
    setView(v);
    const { container } = render(<Shell><Hoy /></Shell>);
    expect(container.textContent).toContain('Entregar el avance');
    expect(container.textContent).not.toContain('¿Dónde va?');
    expect(container.textContent).not.toContain('Todo cerrado');
  });
  it('"Todo cerrado" solo si de verdad no queda nada abierto', () => {
    cuentaReal([sinWs({ done: true })]);
    const { container } = render(<Shell><Hoy /></Shell>);
    expect(container.textContent).toContain('Todo cerrado');
  });
});

describe('workspaces en Cuenta', () => {
  it('renombrar y eliminar desde la fila (al eliminar, la tarea queda sin workspace)', () => {
    cuentaReal([sinWs({ ws: ID(1) })], true);
    const { container, getByText, getByLabelText } = render(<Shell><Cuenta pane="cuenta" /></Shell>);
    act(() => getByLabelText('Renombrar La U').click());
    const input = getByLabelText('Nuevo nombre para La U') as HTMLInputElement;
    act(() => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      set.call(input, 'Facultad');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    act(() => getByText('Guardar').click());
    expect(S().workspaces[0].name).toBe('Facultad');
    act(() => getByLabelText('Archivar Facultad').click());
    expect(container.textContent).toContain('¿Archivar «Facultad»?');
    expect(container.textContent).toContain('Su tarea queda sin workspace. No se borra nada.');
    act(() => getByText('Archivar').click());
    expect(S().workspaces).toEqual([]);
    expect(S().tasks[0].ws).toBeNull();
  });
});

describe('"⋯" del workspace: Renombrar y Archivar', () => {
  const abrirMenu = (getAllByLabelText: (t: string) => HTMLElement[]) => act(() => getAllByLabelText('Opciones de La U')[0].click());

  it('está en la lista lateral y en el encabezado de su vista (no en "Todo")', () => {
    cuentaReal([sinWs({ ws: ID(1) })], true);
    const a = render(<Shell><Hoy /></Shell>);
    // Lista lateral: sí. Encabezado: no, porque está elegido "Todo".
    expect(a.getAllByLabelText('Opciones de La U')).toHaveLength(1);
    expect(a.queryByLabelText('Opciones de Todo')).toBeNull();
    cleanup();
    cuentaReal([sinWs({ ws: ID(1) })], true);
    setS((d) => void (d.ws = ID(1)));
    const b = render(<Shell><Hoy /></Shell>);
    // Lista lateral + encabezado de escritorio + encabezado de celular.
    expect(b.getAllByLabelText('Opciones de La U').length).toBeGreaterThanOrEqual(3);
  });

  it('Renombrar abre un diálogo con el nombre y guarda', () => {
    cuentaReal([], true);
    const r = render(<Shell><Hoy /></Shell>);
    abrirMenu(r.getAllByLabelText);
    act(() => r.getByRole('menuitem', { name: 'Renombrar' }).click());
    const input = r.getByLabelText('Nuevo nombre para La U') as HTMLInputElement;
    expect(input.value).toBe('La U');
    escribir(input, 'Facultad');
    act(() => r.getByText('Guardar').click());
    expect(S().workspaces[0].name).toBe('Facultad');
    expect(r.queryByRole('dialog')).toBeNull();
  });

  it('Archivar pide confirmación; Cancelar no toca nada y Archivar deja las tareas sin workspace', () => {
    cuentaReal([sinWs({ ws: ID(1) })], true);
    const r = render(<Shell><Hoy /></Shell>);
    abrirMenu(r.getAllByLabelText);
    act(() => r.getByRole('menuitem', { name: 'Archivar' }).click());
    const dialogo = r.getByRole('dialog');
    expect(dialogo.textContent).toContain('¿Archivar «La U»?');
    expect(dialogo.textContent).toContain('Su tarea queda sin workspace');
    act(() => r.getByText('Cancelar').click());
    expect(S().workspaces).toHaveLength(1);
    abrirMenu(r.getAllByLabelText);
    act(() => r.getByRole('menuitem', { name: 'Archivar' }).click());
    const boton = [...r.getByRole('dialog').querySelectorAll('button')].find((b) => b.textContent === 'Archivar')!;
    act(() => boton.click());
    expect(S().workspaces).toEqual([]);
    expect(S().tasks[0].ws).toBeNull();
    expect(S().tasks).toHaveLength(1);
  });

  it('Escape cierra el menú', () => {
    cuentaReal([], true);
    const r = render(<Shell><Hoy /></Shell>);
    abrirMenu(r.getAllByLabelText);
    expect(r.getByRole('menu')).toBeTruthy();
    act(() => void window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(r.queryByRole('menu')).toBeNull();
  });
});

describe('banner de Orga en Hoy', () => {
  const deIA = (extra: Partial<Task> = {}) =>
    sinWs({ title: 'Hacer prototipos', src: 'wa', ai: true, banner: true, revisar: false, falta: [], plannedFor: '2026-12-13', ...extra });
  it.each(['cards', 'kanban', 'libreta'])('avisa qué puso y dónde, con los workspaces como botones (%s)', (v) => {
    cuentaReal([deIA({ ws: ID(1) })], true);
    setView(v);
    const { container } = render(<Shell><Hoy /></Shell>);
    expect(container.textContent).toContain('Orga puso «Hacer prototipos» en La U');
    expect(container.textContent).toContain('Listo');
    // La tarea está en Hoy aunque el banner esté abierto.
    expect(openT().map((t) => t.title)).toEqual(['Hacer prototipos']);
  });
  it('sin workspaces no muestra la parte de workspace', () => {
    cuentaReal([deIA()]);
    const { container } = render(<Shell><Hoy /></Shell>);
    expect(container.textContent).toContain('Orga anotó «Hacer prototipos»');
    expect(container.textContent).not.toContain('¿Dónde va?');
    expect(container.textContent).not.toContain('La U');
  });
  it('Por revisar sin fecha pregunta "¿Para cuándo?" y la fila lo marca', () => {
    cuentaReal([deIA({ revisar: true, falta: ['fecha'] })], true);
    const { container } = render(<Shell><Hoy /></Shell>);
    expect(container.textContent).toContain('Por revisar');
    expect(container.textContent).toContain('¿Para cuándo?');
    expect(container.textContent).toContain('Mañana');
  });
  it('para otro día avisa "para el …" con [Hoy] para traerla', () => {
    cuentaReal([deIA({ luego: true, day: 5, plannedFor: '2099-01-01' })]);
    const { container } = render(<Shell><Hoy /></Shell>);
    expect(container.textContent).toMatch(/Orga anotó «Hacer prototipos» para el /);
    expect(openT()).toHaveLength(0);
  });
  it('"Listo" lo cierra', () => {
    cuentaReal([deIA()]);
    const { container, getByText } = render(<Shell><Hoy /></Shell>);
    act(() => getByText('Listo').click());
    expect(container.textContent).not.toContain('Orga anotó');
  });
});

describe('panel de la tarea', () => {
  it('empieza con los minutos de la tarea y muestra el día', () => {
    cuentaReal([sinWs()]);
    const { container } = render(<TaskDrawer id={ID(9)} />);
    expect(container.textContent).toContain('Empezar 25 min');
    expect(container.textContent).not.toContain('Empezar 10 min');
    expect(container.textContent).toMatch(/Hoy · (dom|lun|mar|mié|jue|vie|sáb) \d+/);
  });
  it('sin workspaces no muestra la sugerencia; con workspaces es opcional', () => {
    cuentaReal([sinWs()]);
    const a = render(<TaskDrawer id={ID(9)} />);
    expect(a.container.textContent).not.toContain('Workspace');
    cleanup();
    cuentaReal([sinWs()], true);
    const b = render(<TaskDrawer id={ID(9)} />);
    // "avance" es palabra clave de La U: Orga la sugiere, sin obligar.
    expect(b.container.textContent).toContain('Workspace (opcional) · Orga sugiere el primero');
    expect(b.container.textContent).toContain('La U');
  });
  it('el día se lee de un vistazo', () => {
    const t = sinWs();
    expect(diaDeTarea({ ...t, plannedFor: '2026-12-13' }, '2026-12-13')).toBe('Hoy · dom 13');
    expect(diaDeTarea({ ...t, plannedFor: '2026-12-10' }, '2026-12-13')).toBe('Hoy · dom 13');
    expect(diaDeTarea({ ...t, plannedFor: '2026-12-14' }, '2026-12-13')).toBe('Mañana');
    expect(diaDeTarea({ ...t, plannedFor: '2026-12-18' }, '2026-12-13')).toBe('Vie 18');
    expect(diaDeTarea({ ...t, moved: true }, '2026-12-13')).toBe('Mañana');
    expect(diaDeTarea({ ...t, day: 2 }, '2026-12-13')).toBe('Mar 15');
  });
});

describe('etiqueta "Demo"', () => {
  it('con cuenta real no dice Demo (barra lateral ni Te escribieron)', () => {
    cuentaReal([sinWs()]);
    setCuentaActiva('user_x');
    try {
      const { container } = render(<Shell><Hoy /></Shell>);
      expect(container.textContent).not.toContain('Demo');
    } finally {
      setCuentaActiva(null);
    }
  });
  it('en la demo sigue diciendo Demo', () => {
    loggedIn('hoy');
    const { container } = render(<Shell><Hoy /></Shell>);
    expect(container.textContent).toContain('Demo');
  });
});

describe('Crear perfil · espacios opcionales', () => {
  it('sugiere La U, Trabajo, Personal y otras según "para qué"', () => {
    expect(sugerenciasEspacios([])).toEqual(['La U', 'Trabajo', 'Personal']);
    expect(sugerenciasEspacios(['trabajo'])).toEqual(['Trabajo', 'Clientes', 'Proyectos', 'La U', 'Personal']);
    expect(sugerenciasEspacios(['u', 'vida'])).toEqual(expect.arrayContaining(['Tesis', 'Casa', 'Salud']));
  });
  it('"Ahora no" no crea nada; elegir crea solo los marcados (sin repetir)', () => {
    cuentaReal([]);
    setS((s) => void (s.pfI = 2));
    pfEspacio('La U');
    pfEspaciosSaltar();
    expect(S().workspaces).toEqual([]);
    expect(S().pfI).toBe(3);
    setS((s) => void (s.pfI = 2));
    pfEspacio('La U');
    pfEspacio('Clientes');
    pfEspaciosCrear();
    expect(S().workspaces.map((w) => w.name)).toEqual(['La U', 'Clientes']);
    expect(S().workspaces[1].keywords).toContain('cliente');
    pfEspacio('La U');
    pfEspaciosCrear();
    expect(S().workspaces).toHaveLength(2);
    expect(yaTiene('Trabajo', [{ ...S().workspaces[0], name: 'Trabajo · Homi' }])).toBe(true);
  });
  it.each([0, 1, 2, 3, 4])('paso %i se dibuja', (n) => {
    resetS();
    setS((s) => void (s.pfI = n));
    const { container } = render(<EntryLayout><CrearPerfil /></EntryLayout>);
    expect(container.textContent).toContain(`${n + 1} de 5`);
    if (n === 2) {
      expect(container.textContent).toContain('Ahora no');
      expect(container.textContent).toContain('espacios');
    }
  });
});

describe('ruta raíz /', () => {
  it('sin sesión muestra la landing (no redirige)', () => {
    resetS();
    setUI((u) => void (u.hydrated = true));
    nav.replaced.length = 0;
    const { container } = render(<Home />);
    expect(nav.replaced).toEqual([]);
    expect(container.textContent).toContain('Unirme a la lista de espera');
    expect(container.textContent).toContain('Iniciar sesión');
  });
  it('con sesión y #semana manda a /semana', () => {
    loggedIn('hoy');
    window.location.hash = '#semana';
    nav.replaced.length = 0;
    render(<Home />);
    expect(nav.replaced).toEqual(['/semana']);
    window.location.hash = '';
  });
});

describe('acceso cerrado (rutas)', () => {
  it('/registro ya no existe para el público: sin sesión va a la bienvenida, con sesión a hoy', async () => {
    const { guard } = await import('@/lib/routes');
    resetS();
    expect(guard('registro')).toBe('bienvenida');
    expect(guard('lista-espera')).toBe('lista-espera');
    loggedIn('hoy');
    expect(guard('registro')).toBe('hoy');
    expect(guard('lista-espera')).toBe('hoy');
  });
});

describe('landing: formulario de lista de espera', () => {
  it('arranca con los permisos sin marcar, manda fuente/UTM y muestra "Sos el #N"', async () => {
    resetS();
    window.history.replaceState(null, '', '/?src=qr-evento&utm_campaign=evento');
    const pedidos: { url: string; body: Record<string, unknown> }[] = [];
    const fetchOriginal = globalThis.fetch;
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      pedidos.push({ url, body: JSON.parse(String(init?.body)) });
      return new Response(JSON.stringify({ ok: true, posicion: 42, yaEstaba: false }), { status: 200 });
    }) as typeof fetch;
    try {
      const { default: Formulario } = await import('@/screens/landing/formulario');
      const { container, findByRole } = render(<Formulario />);
      const checks = [...container.querySelectorAll<HTMLInputElement>('input[type=checkbox]')];
      expect(checks).toHaveLength(2);
      expect(checks.every((c) => !c.checked)).toBe(true);
      escribir(container.querySelector<HTMLInputElement>('input[autocomplete=name]')!, 'Sofía Pérez');
      escribir(container.querySelector<HTMLInputElement>('input[type=email]')!, 'sofia@ejemplo.com');
      act(() => container.querySelector<HTMLInputElement>('input[value=ambos]')!.click());
      await act(async () => {
        container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      });
      expect(pedidos[0].url).toBe('/api/lista-espera');
      expect(pedidos[0].body).toMatchObject({
        nombre: 'Sofía Pérez',
        email: 'sofia@ejemplo.com',
        perfil: 'ambos',
        consentimientoEmail: false,
        consentimientoWhatsapp: false,
        fuente: 'qr-evento',
        utm: { campaign: 'evento' },
      });
      expect((await findByRole('status')).textContent).toContain('#42');
    } finally {
      globalThis.fetch = fetchOriginal;
      window.history.replaceState(null, '', '/');
    }
  });

  it('no manda nada si faltan datos y marca los campos', async () => {
    const { default: Formulario } = await import('@/screens/landing/formulario');
    let llamadas = 0;
    const fetchOriginal = globalThis.fetch;
    globalThis.fetch = (async () => {
      llamadas++;
      return new Response('{}');
    }) as typeof fetch;
    try {
      const { container } = render(<Formulario />);
      await act(async () => {
        container.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      });
      expect(llamadas).toBe(0);
      expect(container.textContent).toContain('Contanos tu nombre.');
      expect(container.textContent).toContain('Elegí una opción.');
    } finally {
      globalThis.fetch = fetchOriginal;
    }
  });
});
