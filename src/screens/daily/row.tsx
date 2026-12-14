'use client';
import * as stylex from '@stylexjs/stylex';
import Chk from '@/components/Chk';
import { Ink } from '@/components/sketch';
import { done, openTask, undo, unmove } from '@/state/actions';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import type { Task } from '@/state/types';
import { st } from './daily.styles';
import WsTag from './ws-tag';

type Kind = 'open' | 'moved' | 'done';

type RowProps = {
  t: Task;
  kind: Kind;
};

// Una fila de tarea: círculo para marcar, título, workspace y minutos (o Traer / Deshacer).
export default function Row({ t, kind }: RowProps) {
  const ws = useS((s) => s.ws);
  const closing = useUI((u) => u.closing).includes(t.id);
  const strike = kind === 'done' || closing;
  const title = strike ? (
    <Ink kind="strike" k={'x-' + t.id} color="#EF7A35">
      {t.title}
    </Ink>
  ) : (
    t.title
  );

  switch (kind) {
    case 'open':
      return (
        <div {...stylex.props(ui.glass, st.row, st.filaCelular, closing && st.rowClosing)} data-id={t.id}>
          <Chk closing={closing} onClick={() => done(t.id)} label="Marcar hecha" />
          <span {...stylex.props(st.t)} onClick={() => openTask(t.id)}>
            {title}
          </span>
          {t.revisar ? <span {...stylex.props(st.tag)}>Por revisar</span> : null}
          {ws === 'todo' ? <WsTag id={t.ws} /> : null}
          <span {...stylex.props(st.m)}>{t.min} min</span>
        </div>
      );
    case 'moved':
      return (
        <div {...stylex.props(ui.glass, st.row, st.filaCelular)} data-id={t.id}>
          <span {...stylex.props(st.t, st.tMoved)} onClick={() => openTask(t.id)}>
            {t.title}
          </span>
          <button type="button" onClick={() => unmove(t.id)} {...stylex.props(st.back)}>
            Traer a hoy
          </button>
        </div>
      );
    case 'done':
      return (
        <div {...stylex.props(ui.glass, st.row, st.filaCelular, st.rowDone)}>
          <span {...stylex.props(st.t)}>{title}</span>
          <button type="button" onClick={() => undo(t.id)} {...stylex.props(st.back)}>
            Deshacer
          </button>
        </div>
      );
    default: {
      const _n: never = kind;
      return _n;
    }
  }
}
