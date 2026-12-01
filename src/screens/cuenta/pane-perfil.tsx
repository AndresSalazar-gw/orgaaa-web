'use client';
import * as stylex from '@stylexjs/stylex';
import WsIcon from '@/components/WsIcon';
import { userName } from '@/lib/core';
import { USOS } from '@/lib/data';
import { setBg } from '@/state/actions';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { addWs } from './actions';
import { st } from './cuenta.styles';
import PaneBack from './pane-back';

// Fondos disponibles. El primero es el de por defecto (antes BGS en app.js).
const BGS: [string, string][] = [
  ['tinta', 'Tinta'],
  ['degradado', 'Degradado'],
];

// bgNow() fondo actual. Si el guardado ya no existe, usa 'tinta'.
function bgNow(bg: string | undefined): string {
  return BGS.some((b) => b[0] === bg) ? (bg as string) : 'tinta';
}

// PanePerfil() lo que Orga sabe de vos, fondo de la app y tus workspaces.
export default function PanePerfil() {
  const s = useS();
  const P = s.profile;
  const usos = P.uso.map((k) => (USOS.find((u) => u[0] === k) || [0, k])[1]).join(', ') || '—';

  return (
    <>
      <PaneBack />
      <h1 {...stylex.props(st.paneH1)}>
        Hola, {userName(s)}.<br />
        <span {...stylex.props(st.paneH1Span)}>Esto sabe Orga de vos.</span>
      </h1>
      <div {...stylex.props(st.pfgrid)}>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>Correo</div>
          <div {...stylex.props(st.pfV)}>{P.email || 'andrea.m@gmail.com'}</div>
        </div>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>A qué te dedicás</div>
          <div {...stylex.props(st.pfV)}>{P.rubro || '—'}</div>
        </div>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>Lo usás para</div>
          <div {...stylex.props(st.pfV)}>{usos}</div>
        </div>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>Nos conociste por</div>
          <div {...stylex.props(st.pfV)}>{P.fuente || '—'}</div>
        </div>
      </div>
      <div {...stylex.props(st.sect)}>
        <span>Fondo de la app</span>
      </div>
      <div {...stylex.props(ui.chiprow, st.chiprowMt)}>
        {BGS.map(([k, l]) => (
          <button
            type="button"
            key={k}
            {...stylex.props(ui.chip, bgNow(s.bg) === k && ui.chipOn)}
            onClick={() => setBg(k)}
          >
            {l}
          </button>
        ))}
      </div>
      <div {...stylex.props(st.sect)}>
        <span>Tus workspaces</span>
        <button type="button" {...stylex.props(st.sectBtn)} onClick={addWs}>
          + Agregar
        </button>
      </div>
      {s.workspaces.map((w) => (
        <div key={w.id} {...stylex.props(ui.glass, st.row)}>
          <WsIcon icon={w.icon} color={w.color} />
          <span {...stylex.props(st.rowT)}>
            {w.name}
            <br />
            <span {...stylex.props(ui.label)}>{[...w.channels.slice(0, 2), ...w.people.slice(0, 2)].join(' · ')}</span>
          </span>
          <span {...stylex.props(st.rowM)}>{s.tasks.filter((t) => t.ws === w.id && !t.done).length} pendientes</span>
        </div>
      ))}
    </>
  );
}
