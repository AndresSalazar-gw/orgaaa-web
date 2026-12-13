'use client';
import * as stylex from '@stylexjs/stylex';
import { classify, diaDeTarea, findT, msgFor } from '@/lib/core';
import { SRC } from '@/lib/data';
import { I } from '@/lib/icons';
import { advice, useAdviceText } from '@/state/ai';
import { assign, done, focus, minFoco, move } from '@/state/actions';
import { useS } from '@/state/store';
import { closeAll, useUI } from '@/state/ui';
import { esEtiquetaRelativa } from '@/server/tareas/fechas';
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

// Panel de detalle de una tarea: día, consejo, empezar, mañana, hecho, workspace (opcional) y mensaje original.
export default function TaskDrawer({ id, learned }: { id: string; learned?: string }) {
  const s = useS();
  const t = findT(id, s);
  const streamed = useAdviceText(id);
  const advBusy = useUI((u) => u.advBusy);
  if (!t) return null;
  const m = msgFor(id, s);
  const tip = streamed || t.start;
  const busy = advBusy === id;
  const dia = diaDeTarea(t);
  const minutos = minFoco(t);
  // Sin workspace, Orga sugiere uno (si alguna regla coincide) y lo pone primero. Es opcional.
  const sugerido = !t.ws ? classify(t.title, t.from, t.chat, s).ws : null;
  const opciones = sugerido ? [...s.workspaces].sort((a, b) => (a.id === sugerido ? -1 : b.id === sugerido ? 1 : 0)) : s.workspaces;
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
      <span {...stylex.props(st.diaTag, dia.startsWith('Hoy') && st.diaTagHoy)}>{dia}</span>
      <h3 {...stylex.props(st.h3)}>{t.title}</h3>
      <p {...stylex.props(st.dtTip)}>{tip}</p>
      <button
        type="button"
        onClick={() => focus(id, minutos)}
        {...stylex.props(ui.wbtn, ui.wbtnFull, st.focusBtn)}
      >
        Empezar {minutos} min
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
        {/* "Para" solo si es una fecha límite propia ("antes del 20", "Vie"): "Hoy" ya está arriba. */}
        {!esEtiquetaRelativa(t.due) && !dia.toLowerCase().startsWith(t.due.toLowerCase()) ? (
          <div {...stylex.props(st.metaRow)}>
            <span {...stylex.props(st.metaLabel)}>Para</span>
            <span>{t.due}</span>
          </div>
        ) : null}
        <div {...stylex.props(st.metaRow)}>
          <span {...stylex.props(st.metaLabel)}>Tiempo</span>
          <span>{t.min} min</span>
        </div>
        <div {...stylex.props(st.metaRow)}>
          <span {...stylex.props(st.metaLabel)}>Prioridad</span>
          <span>{prioLabel(t.prio)}</span>
        </div>
      </div>
      {s.workspaces.length ? (
        <>
          <p {...stylex.props(st.qlab)}>
            {t.ws ? 'Workspace · tocá para cambiar' : sugerido ? 'Workspace (opcional) · Orga sugiere el primero' : 'Workspace (opcional)'}
          </p>
          <div {...stylex.props(st.wspick)}>
            {opciones.map((w) => {
              const x = stylex.props(ui.wstag, st.wsChip, t.ws !== w.id && w.id !== sugerido && st.wstDim);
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
        </>
      ) : null}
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
