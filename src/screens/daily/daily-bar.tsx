'use client';
import * as stylex from '@stylexjs/stylex';
import { SkTabs } from '@/components/sketch';
import WsMenu from '@/components/WsMenu';
import { dayStr, wsName } from '@/lib/core';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { reorg } from '@/state/ai';
import { heyOrgaVoz, setView } from '@/state/actions';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import { st } from './daily.styles';
import { ico } from './ico';

type Tab = 'hoy' | 'semana';

// Las 3 vistas de Daily: [id, nombre, ícono].
const VIEWS = [
  ['cards', 'Tarjetas', I.cards],
  ['kanban', 'Kanban', I.kanban],
  ['libreta', 'Libreta', I.libreta],
] as const;

// Barra de arriba de Daily: pestañas Hoy | Semana, fecha, selector de vista y Reordenar.
export default function DailyBar({ tab }: { tab: Tab }) {
  const s = useS();
  const reorgBusy = useUI((u) => u.reorgBusy);
  return (
    <div {...stylex.props(st.bar)}>
      {/* Escritorio: pestañas Hoy | Semana y la fecha con el workspace. */}
      <div {...stylex.props(st.tabsEscritorio)}>
        <SkTabs activeKey={tab}>
          <button type="button" data-sktab="hoy" onClick={() => go('hoy')}>
            Hoy
          </button>
          <button type="button" data-sktab="semana" onClick={() => go('semana')}>
            Semana
          </button>
        </SkTabs>
      </div>
      <span {...stylex.props(st.when)}>
        {dayStr()} · {wsName(s.ws, s)}
        {/* En la vista de un workspace: "⋯" con Renombrar y Archivar. */}
        {s.ws !== 'todo' ? <WsMenu id={s.ws} /> : null}
      </span>
      {/* Celular: un solo encabezado "Hoy · <fecha>" y un link a la otra vista. */}
      <div {...stylex.props(st.hoyCel)}>
        <b {...stylex.props(st.hoyCelTitulo)}>{tab === 'hoy' ? 'Hoy' : 'Semana'}</b>
        <span {...stylex.props(st.hoyCelFecha)}>· {dayStr()}</span>
        {s.ws !== 'todo' ? (
          <span {...stylex.props(st.hoyCelWs)}>
            · {wsName(s.ws, s)}
            <WsMenu id={s.ws} />
          </span>
        ) : null}
        <button type="button" {...stylex.props(st.hoyCelLink)} onClick={() => go(tab === 'hoy' ? 'semana' : 'hoy')}>
          {tab === 'hoy' ? 'Semana ›' : '‹ Hoy'}
        </button>
      </div>
      <span {...stylex.props(st.sp)} />
      {tab === 'hoy' ? (
        <div {...stylex.props(ui.glass, st.seg)} data-coach="seg">
          {VIEWS.map(([k, name, icon]) => (
            <button
              key={k}
              type="button"
              title={name}
              onClick={() => setView(k)}
              {...stylex.props(st.segBtn, s.view === k && st.segBtnOn)}
            >
              {ico(icon, st.segIcon)}
              <span {...stylex.props(st.segLabel)}>{name}</span>
            </button>
          ))}
        </div>
      ) : null}
      <button
        type="button"
        onClick={heyOrgaVoz}
        aria-label="Hablar con Orga"
        {...stylex.props(ui.gbtn, ui.glass, st.vozBtn)}
      >
        {/* Garabato de Orga en vez del micrófono. */}
        {ico(I.garabato, st.vozIcon)}
        Hey Orga
      </button>
      <button
        type="button"
        onClick={() => void reorg()}
        {...stylex.props(ui.gbtn, ui.glass, st.reorgBtn, reorgBusy && ui.gbtnBusy)}
      >
        ✳ Reordenar
      </button>
    </div>
  );
}
