'use client';
import { cloneElement, type ReactElement, type ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { addWs } from '@/screens/cuenta/actions';
import Av from '@/components/Av';
import DotAi from '@/components/DotAi';
import Kbd from '@/components/Kbd';
import Logo from '@/components/Logo';
import WsIcon from '@/components/WsIcon';
import WsMenu from '@/components/WsMenu';
import { srcOn, userName, wsAll } from '@/lib/core';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { setWs } from '@/state/actions';
import { useS } from '@/state/store';
import type { AppState } from '@/state/types';
import { useUI } from '@/state/ui';
import { colors, fonts, sizes } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';
import { ui } from '@/styles/ui';

const st = stylex.create({
  // .shell — grid barra + main; overflow-x clip para que nada empuje horizontal.
  shell: {
    position: 'relative',
    zIndex: 1,
    display: 'grid',
    gridTemplateColumns: { default: `${sizes.side} minmax(0, 1fr)`, [MQ.phone]: 'minmax(0, 1fr)' },
    minHeight: '100vh',
    overflowX: 'clip',
  },
  // .side — barra lateral (se oculta en celular).
  side: {
    position: 'sticky',
    top: 0,
    height: '100vh',
    padding: '26px 18px 20px',
    display: { default: 'flex', [MQ.phone]: 'none' },
    flexDirection: 'column',
    gap: '6px',
    borderRightWidth: '1px',
    borderRightStyle: 'solid',
    borderRightColor: colors.line,
    backgroundColor: 'rgba(5, 5, 5, 0.55)',
    backdropFilter: 'blur(20px)',
    zIndex: 5,
  },
  // .side .brand
  brand: {
    padding: '4px 10px 18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // .nav
  nav: {
    display: 'grid',
    gap: '4px',
  },
  // .nav button
  navBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '11px 12px',
    borderRadius: '14px',
    fontSize: '15px',
    fontWeight: 500,
    color: { default: colors.mu, ':hover': '#fff' },
    backgroundColor: { default: 'transparent', ':hover': 'rgba(255, 255, 255, 0.05)' },
    transition: 'all 0.15s',
    textAlign: 'left',
    width: '100%',
  },
  // .nav button.on
  navOn: {
    color: '#fff',
    backgroundColor: { default: 'rgba(255, 255, 255, 0.1)', ':hover': 'rgba(255, 255, 255, 0.1)' },
  },
  // .nav button svg
  navIcon: {
    width: '20px',
    height: '20px',
    flex: 'none',
  },
  // Botón "Hey Orga": en reposo, transparente con contorno naranja de 1.5px y texto/garabato naranja.
  // En hover y foco se llena de naranja (texto oscuro). El fondo va con backgroundColor
  // (StyleX 0.19 descarta el atajo `background`).
  // El contorno es una sombra interior y no un border: Chrome redondea border-width a píxeles
  // enteros (1.5px se veía como 1px). La sombra no se redondea ni agranda el botón.
  orgaBtn: {
    boxShadow: `inset 0 0 0 1.5px ${colors.orange}`,
    color: { default: colors.orange, ':hover': '#111', ':focus-visible': '#111' },
    backgroundColor: { default: 'transparent', ':hover': colors.orange, ':focus-visible': colors.orange },
    transition: 'background-color 0.2s ease, color 0.2s ease',
    marginTop: '4px',
    marginBottom: '4px',
  },
  // Con el chat abierto (/orga) queda lleno de naranja, como antes.
  orgaBtnOn: {
    color: { default: '#111', ':hover': '#111' },
    backgroundColor: { default: colors.orange, ':hover': colors.orange },
  },
  // .nav button kbd (atajo ⌘K): toma el color del botón (naranja en reposo, oscuro lleno).
  orgaKbd: {
    marginLeft: 'auto',
    borderColor: 'currentColor',
    color: 'inherit',
    opacity: 0.6,
  },
  // .side .sec
  sec: {
    fontSize: '11.5px',
    color: colors.fa,
    padding: '18px 12px 6px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // .side .sec button
  secAdd: {
    color: { default: colors.fa, ':hover': '#fff' },
    fontSize: '16px',
    lineHeight: 1,
  },
  // .wslist
  wslist: {
    display: 'grid',
    gap: '2px',
  },
  // .wslist button
  wsBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 10px',
    borderRadius: '12px',
    fontSize: '14px',
    color: { default: colors.mu, ':hover': '#fff' },
    backgroundColor: { default: 'transparent', ':hover': 'rgba(255, 255, 255, 0.05)' },
    textAlign: 'left',
    width: '100%',
  },
  // .wslist button.on
  wsOn: {
    color: '#fff',
    backgroundColor: { default: 'rgba(255, 255, 255, 0.08)', ':hover': 'rgba(255, 255, 255, 0.08)' },
  },
  // Fila: el workspace + su "⋯".
  wsFila: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
  },
  wsNombre: {
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  wsMas: {
    minWidth: '28px',
    minHeight: '28px',
    fontSize: '16px',
  },
  // .wslist .n
  wsN: {
    marginLeft: 'auto',
    fontSize: '12px',
    color: colors.fa,
  },
  // .side .me
  me: {
    marginTop: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px',
    borderRadius: '16px',
    textAlign: 'left',
    width: '100%',
    backgroundColor: { ':hover': 'rgba(255, 255, 255, 0.05)' },
  },
  // .side .me .av
  meAv: {
    width: '34px',
    height: '34px',
    fontSize: '14px',
  },
  // .side .me b
  meName: {
    fontSize: '14px',
    fontWeight: 600,
    display: 'block',
    fontFamily: fonts.sans,
  },
  // .main
  main: {
    minWidth: 0,
    padding: { default: '64px clamp(28px, 4vw, 56px) 64px', [MQ.phone]: '62px 18px 120px' },
  },
  // .tabbar — oculta en escritorio; barra inferior de 3 en celular.
  tabbar: {
    display: { default: 'none', [MQ.phone]: 'flex' },
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    bottom: '18px',
    width: 'min(300px, calc(100% - 36px))',
    height: '64px',
    borderRadius: '32px',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: '8px',
    paddingRight: '8px',
    zIndex: 50,
  },
  // .tabbar button
  tabBtn: {
    flex: 1,
    height: '50px',
    borderRadius: '25px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    fontSize: '10.5px',
    fontWeight: 600,
    color: colors.fa,
  },
  // .tabbar button.on
  tabOn: {
    color: '#fff',
  },
  // .tabbar button svg
  tabIcon: {
    width: '21px',
    height: '21px',
  },
  // .tabbar .mic — mismo criterio que "Hey Orga" en escritorio: en reposo, transparente con
  // contorno naranja de 1.5px (sombra interior: Chrome redondea border-width) y micrófono naranja.
  // Se llena de naranja al presionarlo y con foco de teclado.
  mic: {
    flex: 'none',
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    boxShadow: `inset 0 0 0 1.5px ${colors.orange}`,
    backgroundColor: { default: 'transparent', ':active': colors.orange, ':focus-visible': colors.orange },
    color: { default: colors.orange, ':active': '#111', ':focus-visible': '#111' },
    transition: 'background-color 0.2s ease, color 0.2s ease',
    marginLeft: '6px',
    marginRight: '6px',
  },
  // .tabbar .mic.on — en /orga queda lleno de naranja, con el micrófono oscuro.
  micOn: {
    backgroundColor: { default: colors.orange, ':active': colors.orange },
    color: { default: '#111', ':active': '#111' },
  },
});

type Sec = 'daily' | 'orga' | 'cuenta';

// sectionOf() dice qué ítem de la barra está activo, igual que shell() en la versión sin React.
function sectionOf(route: string): Sec {
  if (route === 'hoy' || route === 'semana') return 'daily';
  if (route === 'orga') return 'orga';
  return 'cuenta';
}

// ico() aplica el tamaño StyleX al SVG de I.* (no hay className en el mapa).
function ico(el: ReactElement, style: stylex.StyleXStyles) {
  return cloneElement(el, stylex.props(style));
}

// wsCount() cuenta pendientes visibles de un workspace (o de todos si id === 'todo').
function wsCount(id: string, s: AppState) {
  return s.tasks.filter(
    (t) => !t.done && !t.moved && srcOn(t.src, s) && (id === 'todo' || t.ws === id),
  ).length;
}

// Shell() arma el esqueleto: barra lateral (escritorio) + <main> + barra inferior (celular).
export default function Shell({ children }: { children: ReactNode }) {
  const route = useUI((u) => u.route);
  const sampleOn = useUI((u) => !!u.ai.sample);
  const s = useS();
  const sec = sectionOf(route);
  const nm = userName(s);
  const rows = wsAll(s);

  return (
    <>
      <div {...stylex.props(st.shell)}>
        <nav {...stylex.props(st.side)} aria-label="Principal">
          <div {...stylex.props(st.brand)}>
            <Logo size="brand" />
          </div>
          <div {...stylex.props(st.nav)}>
            <button
              type="button"
              {...stylex.props(st.navBtn, sec === 'daily' && st.navOn)}
              data-coach="nav-hoy"
              onClick={() => go('hoy')}
            >
              {ico(I.daily, st.navIcon)}
              {/* La pantalla se llama Hoy (antes decía "Daily"). */}
              Hoy
            </button>
            <button
              type="button"
              {...stylex.props(st.navBtn, st.orgaBtn, sec === 'orga' && st.orgaBtnOn)}
              data-coach="orga-btn"
              onClick={() => go('orga')}
            >
              {/* Garabato de Orga en vez del micrófono (este botón abre el chat). */}
              {ico(I.garabato, st.navIcon)}
              Hey Orga
              <Kbd xstyle={st.orgaKbd}>⌘K</Kbd>
            </button>
            <button
              type="button"
              {...stylex.props(st.navBtn, sec === 'cuenta' && st.navOn)}
              onClick={() => go('cuenta')}
            >
              {ico(I.user, st.navIcon)}
              Cuenta
            </button>
          </div>
          <div {...stylex.props(st.sec)}>
            <span>Workspaces</span>
            <button type="button" {...stylex.props(st.secAdd)} aria-label="Agregar workspace" onClick={addWs}>
              +
            </button>
          </div>
          <div {...stylex.props(st.wslist)} data-coach="wslist">
            {rows.map(([id, name, icon, color]) => {
              const n = wsCount(id, s);
              return (
                <div key={id} {...stylex.props(st.wsFila)}>
                  <button type="button" {...stylex.props(st.wsBtn, s.ws === id && st.wsOn)} onClick={() => setWs(id)}>
                    <WsIcon icon={icon} color={color} size="xs" />
                    <span {...stylex.props(st.wsNombre)}>{name}</span>
                    <span {...stylex.props(st.wsN)}>{n || ''}</span>
                  </button>
                  {/* "⋯": Renombrar y Archivar (no en "Todo"). */}
                  {id === 'todo' ? null : <WsMenu id={id} xstyle={st.wsMas} />}
                </div>
              );
            })}
          </div>
          <button type="button" {...stylex.props(st.me)} data-coach="me" onClick={() => go('cuenta')}>
            <Av name={nm} xstyle={st.meAv} />
            <span>
              <b {...stylex.props(st.meName)}>{nm}</b>
              <span {...stylex.props(ui.label)}>
                <DotAi on={sampleOn} />
              </span>
            </span>
          </button>
        </nav>
        <main {...stylex.props(st.main)}>{children}</main>
      </div>
      <nav {...stylex.props(ui.glass, st.tabbar)} aria-label="Principal">
        <button
          type="button"
          {...stylex.props(st.tabBtn, sec === 'daily' && st.tabOn)}
          data-coach="nav-hoy"
          onClick={() => go('hoy')}
        >
          {ico(I.daily, st.tabIcon)}
          {/* La pantalla se llama Hoy (antes la pestaña decía "Daily"). */}
          Hoy
        </button>
        <button
          type="button"
          {...stylex.props(st.tabBtn, st.mic, sec === 'orga' && st.micOn)}
          data-coach="orga-btn"
          aria-label="Hey Orga"
          onClick={() => go('orga')}
        >
          {ico(I.mic, st.tabIcon)}
        </button>
        <button
          type="button"
          {...stylex.props(st.tabBtn, sec === 'cuenta' && st.tabOn)}
          data-coach="me"
          onClick={() => go('cuenta-menu')}
        >
          {ico(I.user, st.tabIcon)}
          Cuenta
        </button>
      </nav>
    </>
  );
}
