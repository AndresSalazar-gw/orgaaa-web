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
import { setUI } from '@/state/ui';
import type { RouteName } from '@/lib/routes';
import Shell from '@/chrome/Shell';
import Chrome from '@/chrome/Chrome';
import EntryLayout from '@/chrome/EntryLayout';
import Bienvenida from '@/screens/entry/Bienvenida';
import IniciarSesion from '@/screens/entry/IniciarSesion';
import Registro from '@/screens/entry/Registro';
import SsoCallback from '@/screens/entry/SsoCallback';
import Intro from '@/screens/entry/Intro';
import CrearPerfil from '@/screens/entry/CrearPerfil';
import Hoy from '@/screens/daily/Hoy';
import Semana from '@/screens/daily/Semana';
import TaskDrawer from '@/screens/daily/TaskDrawer';
import Orga from '@/screens/orga/Orga';
import Cuenta from '@/screens/cuenta/Cuenta';
import NuevoWorkspace from '@/screens/cuenta/NuevoWorkspace';
import ConnectModal from '@/screens/cuenta/ConnectModal';
import ShareModal from '@/screens/cuenta/ShareModal';
import TourModal from '@/chrome/TourModal';
import Home from '../app/page';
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
];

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

describe('ruta raíz /', () => {
  it('sin sesión manda a la bienvenida', () => {
    resetS();
    setUI((u) => void (u.hydrated = true));
    nav.replaced.length = 0;
    render(<Home />);
    expect(nav.replaced).toEqual(['/bienvenida']);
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
