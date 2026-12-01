'use client';
import * as stylex from '@stylexjs/stylex';
import { findT, msgFor } from '@/lib/core';
import { SRC } from '@/lib/data';
import { I } from '@/lib/icons';
import { advice, useAdviceText } from '@/state/ai';
import { assign, done, focus, move } from '@/state/actions';
import { useS } from '@/state/store';
import { closeAll, useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import { st } from './daily.styles';
import { ico } from './ico';

// Nombre de la prioridad tal cual el array de la versión sin React ['', 'Ahora', 'Esta semana', 'Cuando podás'].
function prioLabel(p: number): string {
  switch (p) {
    case 1:
      return 'Ahora';
    case 2:
      return 'Esta semana';
    case 3:
      return 'Cuando podás';
    default:
      return '';
  }
}

// Panel de detalle de una tarea: consejo, empezar, mañana, hecho, workspace y mensaje original.
export default function TaskDrawer({ id, learned }: { id: string; learned?: string }) {
  const s = useS();
  const t = findT(id, s);
  const streamed = useAdviceText(id);
  const advBusy = useUI((u) => u.advBusy);
  if (!t) return null;
  const m = msgFor(id, s);
  const tip = streamed || t.start;
  const busy = advBusy === id;
  return (
    <div>
      <div {...stylex.props(st.top)}>
        <span {...stylex.props(ui.label)}>
          {SRC[t.src].name} · {t.from}
        </span>
        <button type="button" onClick={closeAll} aria-label="Cerrar" {...stylex.props(ui.ib)}>
          {ico(I.x, ui.ibIcon)}
        </button>
      </div>
      <h3 {...stylex.props(st.h3)}>{t.title}</h3>
      <p {...stylex.props(st.dtTip)}>{tip}</p>
      <button
        type="button"
        onClick={() => focus(id)}
        {...stylex.props(ui.wbtn, ui.wbtnFull, st.focusBtn)}
      >
        Empezar 10 min
      </button>
      <div {...stylex.props(st.acts3)}>
        <button
          type="button"
          onClick={() => void advice(id)}
          {...stylex.props(st.actBtn, busy && st.actBusy)}
        >
          <span {...stylex.props(st.actStar)}>✳</span>
          Otro consejo
        </button>
        <button type="button" onClick={() => move(id)} {...stylex.props(st.actBtn)}>
          {ico(I.later, st.actIcon)}
          Mañana
        </button>
        <button type="button" onClick={() => done(id)} {...stylex.props(st.actBtn)}>
          {ico(I.checkL, st.actIcon)}
          Hecho
        </button>
      </div>
      <div {...stylex.props(st.meta)}>
        <div {...stylex.props(st.metaRow)}>
          <span {...stylex.props(st.metaLabel)}>Para</span>
          <span>{t.due}</span>
        </div>
        <div {...stylex.props(st.metaRow)}>
          <span {...stylex.props(st.metaLabel)}>Tiempo</span>
          <span>{t.min} min</span>
        </div>
        <div {...stylex.props(st.metaRow)}>
          <span {...stylex.props(st.metaLabel)}>Prioridad</span>
          <span>{prioLabel(t.prio)}</span>
        </div>
      </div>
      <p {...stylex.props(st.qlab)}>Workspace · tocá para mover</p>
      <div {...stylex.props(st.wspick)}>
        {s.workspaces.map((w) => {
          const x = stylex.props(ui.wstag, t.ws !== w.id && st.wstDim);
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => assign(id, w.id)}
              {...x}
              style={{ ...x.style, ['--c' as string]: w.color }}
            >
              {t.ws === w.id ? '✓ ' : ''}
              {w.name}
            </button>
          );
        })}
      </div>
      {learned ? <p {...stylex.props(st.learn)}>✳ Orga aprendió: {learned}</p> : null}
      {m ? (
        <div {...stylex.props(st.quote)}>
          <small {...stylex.props(st.quoteSmall)}>
            Mensaje original · {m.chat || SRC[m.src].name} · {m.time}
          </small>
          “{m.gist}”
        </div>
      ) : null}
    </div>
  );
}
