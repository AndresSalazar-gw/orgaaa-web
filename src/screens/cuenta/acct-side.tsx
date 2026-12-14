'use client';
import { cloneElement, type ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import Av from '@/components/Av';
import WsIcon from '@/components/WsIcon';
import WsMenu from '@/components/WsMenu';
import { DIGEST } from '@/lib/data';
import { I } from '@/lib/icons';
import { userName, wsAll, wsName } from '@/lib/core';
import type { AppRoute } from '@/lib/routes';
import { go } from '@/lib/routes';
import { logout, reset, setWs } from '@/state/actions';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { addWs, toggleAcct } from './actions';
import { st } from './cuenta.styles';

type MenuIcon = 'clock' | 'prog' | 'recap' | 'mcp' | 'wid' | 'plan';

// item() una fila del menú de Cuenta (ícono + texto + dato a la derecha).
function MenuItem({
  ic,
  label,
  right,
  href,
  on,
}: {
  ic: MenuIcon;
  label: string;
  right: ReactNode;
  href: AppRoute;
  on: boolean;
}) {
  return (
    <button type="button" {...stylex.props(st.mi, on && st.miOn)} onClick={() => go(href)}>
      <span {...stylex.props(st.mico)}>{cloneElement(I[ic], stylex.props(st.micoSvg))}</span>
      <span {...stylex.props(st.ml)}>{label}</span>
      {right}
    </button>
  );
}

// acctSide() columna izquierda de Cuenta: perfil plegable con workspaces + menú.
export default function AcctSide({ cur }: { cur: string }) {
  const s = useS();
  const nm = userName(s);
  const on = Object.keys(s.sources).filter((k) => s.sources[k]).length;
  const digestLabel = (DIGEST.find((d) => d[0] === s.digest) || DIGEST[0])[1];

  return (
    <div>
      <div {...stylex.props(ui.glass, st.acct)}>
        <button type="button" {...stylex.props(st.accH)} onClick={toggleAcct}>
          <Av name={nm} xstyle={st.accAv} />
          <span {...stylex.props(st.flex1)}>
            <b {...stylex.props(st.pn)}>{nm}</b>
            <br />
            <span {...stylex.props(ui.label)}>
              {wsName(s.ws, s)} · {s.workspaces.length} workspaces
            </span>
          </span>
          <span {...stylex.props(st.chev, s.acctOpen && st.chevOpen)}>{I.chev}</span>
        </button>
        <div {...stylex.props(st.accBody, s.acctOpen && st.accBodyOpen)}>
          <div {...stylex.props(st.accBodyInner)}>
            <div {...stylex.props(st.accSep)} />
            {wsAll(s).map((w) => (
              <div key={w[0]} {...stylex.props(st.wsrowFila)}>
                <button type="button" {...stylex.props(st.wsrow, s.ws === w[0] && st.wsrowOn)} onClick={() => setWs(w[0])}>
                  <WsIcon icon={w[2]} color={w[3] && s.ws === w[0] ? w[3] : undefined} />
                  <span {...stylex.props(st.flex1)}>{w[1]}</span>
                  {s.ws === w[0] ? <span {...stylex.props(ui.o)}>✓</span> : null}
                </button>
                {/* "⋯": Renombrar y Archivar (en el celular, esta es la lista de workspaces). */}
                {w[0] === 'todo' ? null : <WsMenu id={w[0]} />}
              </div>
            ))}
            <button type="button" {...stylex.props(st.wsrow)} onClick={addWs}>
              <WsIcon icon="+" add />
              <span {...stylex.props(st.flex1)}>Agregar workspace</span>
            </button>
            <button type="button" {...stylex.props(st.wsrow)} onClick={() => go('cuenta')}>
              <span {...stylex.props(st.wsicoAdd)}>{cloneElement(I.user, stylex.props(st.userIco))}</span>
              <span {...stylex.props(st.flex1)}>Ver perfil</span>
            </button>
          </div>
        </div>
      </div>
      <div {...stylex.props(st.menu)}>
        <MenuItem
          ic="clock"
          label="Resumen diario"
          href="resumen"
          on={cur === 'resumen'}
          right={<span {...stylex.props(st.m)}>{digestLabel}</span>}
        />
        <MenuItem
          ic="prog"
          label="Tu progreso"
          href="progreso"
          on={cur === 'progreso'}
          right={<span {...stylex.props(st.m)}>Privado</span>}
        />
        <MenuItem
          ic="recap"
          label="Tu Recap"
          href="recap"
          on={cur === 'recap'}
          right={<span {...stylex.props(ui.badge, ui.badgeLime)}>Compartir</span>}
        />
        <MenuItem
          ic="mcp"
          label="Conexiones"
          href="conexiones"
          on={cur === 'conexiones'}
          right={<span {...stylex.props(st.m)}>{on} apps</span>}
        />
        <MenuItem
          ic="wid"
          label="Widgets"
          href="widgets"
          on={cur === 'widgets'}
          right={<span {...stylex.props(st.m)}>iPhone · Mac</span>}
        />
        <MenuItem
          ic="plan"
          label="Tu plan"
          href="plan"
          on={cur === 'plan'}
          right={<span {...stylex.props(ui.badge)}>Gratis</span>}
        />
      </div>
      <button type="button" {...stylex.props(st.reset)} onClick={logout}>
        Cerrar sesión
      </button>
      <button type="button" {...stylex.props(st.reset, st.resetSpaced)} onClick={reset}>
        Reiniciar demo
      </button>
    </div>
  );
}
