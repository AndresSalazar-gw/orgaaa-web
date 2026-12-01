'use client';
import * as stylex from '@stylexjs/stylex';
import { Ink } from '@/components/sketch';
import { dayStr, openT, vis } from '@/lib/core';
import { done, openTask, undo } from '@/state/actions';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import type { Task } from '@/state/types';
import { st } from './daily.styles';

type LineCls = '' | 'done';

// Vista Libreta: la misma lista como hoja de papel, con casillas y tachones a mano.
export default function Libreta() {
  const s = useS();
  const closing = useUI((u) => u.closing);
  const o = openT(s);
  const d = vis(s).filter((t) => t.done);
  const m = vis(s).filter((t) => !t.done && t.moved);
  return (
    <div {...stylex.props(st.paper)}>
      <div {...stylex.props(st.paperPh)}>
        Pendientes <small {...stylex.props(st.paperPhSmall)}>{dayStr().toLowerCase()}</small>
      </div>
      {o.map((t) => (
        <Line key={t.id} t={t} cls="" closing={closing.includes(t.id)} />
      ))}
      {d.map((t) => (
        <Line key={t.id} t={t} cls="done" closing={false} />
      ))}
      {m.length ? (
        <div {...stylex.props(st.pnote)}>→ mañana: {m.map((t) => t.title).join(', ')}</div>
      ) : null}
      <div {...stylex.props(st.pdoodle)}>✳ te ordenaaa</div>
    </div>
  );
}

type LineProps = {
  t: Task;
  cls: LineCls;
  closing: boolean;
};

// Un renglón de la libreta: casilla a mano, título (tachado si está hecha) y minutos.
function Line({ t, cls, closing }: LineProps) {
  const isDone = cls === 'done';
  const strike = isDone || closing;
  const hl = t.prio === 1 && !isDone;
  return (
    <div {...stylex.props(st.ln, isDone && st.lnDone)} data-id={t.id}>
      <Ink
        as="button"
        kind={isDone ? 'boxcheck' : 'box'}
        k={`b-${t.id}-${cls}`}
        color="#1d2a4a"
        xstyle={st.box}
        onClick={() => (isDone ? undo(t.id) : done(t.id))}
        aria-label="Marcar"
      />
      <span
        {...stylex.props(st.lnTitle, hl && st.hl)}
        onClick={() => openTask(t.id)}
      >
        {strike ? (
          <Ink kind="strike" k={'lx-' + t.id} color="#c0392b">
            {t.title}
          </Ink>
        ) : (
          t.title
        )}
      </span>
      <small {...stylex.props(st.lnSmall)}>{t.min}'</small>
    </div>
  );
}
