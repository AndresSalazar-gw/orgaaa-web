'use client';
import * as stylex from '@stylexjs/stylex';
import { HandRing, Ink } from '@/components/sketch';
import { srcOn } from '@/lib/core';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { st } from './cuenta.styles';
import PaneBack from './pane-back';

type LiKind = 'ok' | 'no' | 'pend';

// prefixDe() el puntito o el círculo delante de cada línea (Cumpliste no lleva).
function prefixDe(kind: LiKind): string {
  switch (kind) {
    case 'ok':
      return '';
    case 'no':
      return '· ';
    case 'pend':
      return '○ ';
    default: {
      const _n: never = kind;
      return _n;
    }
  }
}

// li() una línea de Cumpliste / No se dio / Pendientes (con tachón en las hechas).
function Li({ arr, kind }: { arr: string[]; kind: LiKind }) {
  const prefix = prefixDe(kind);
  return (
    <>
      {arr.map((x, i) => (
        <div key={`${kind}-${i}-${x.slice(0, 8)}`} {...stylex.props(st.pli, kind === 'no' && st.pliNo)}>
          {prefix}
          {kind === 'ok' ? (
            <Ink kind="strike" k={`p-${i}-${x.slice(0, 8)}`} color="#D8F35B">
              {x}
            </Ink>
          ) : (
            <span>{x}</span>
          )}
        </div>
      ))}
    </>
  );
}

// PaneProgreso() porcentaje cumplido, por workspace, lo que cumpliste y lo que no se dio.
export default function PaneProgreso() {
  const s = useS();
  const all = s.tasks.filter((t) => srcOn(t.src, s) && t.ws);
  const d = all.filter((t) => t.done);
  const o = all.filter((t) => !t.done && !t.moved);
  const m = all.filter((t) => !t.done && t.moved);
  const doneN = d.length + s.hist.done.length;
  const tot = doneN + o.length + m.length + s.hist.missed.length;
  const pct = tot ? Math.round((doneN / tot) * 100) : 0;
  const ws = s.workspaces.map((w) => {
    const ts = s.tasks.filter((t) => t.ws === w.id);
    return { w, dn: ts.filter((t) => t.done).length, tot: ts.length };
  });

  return (
    <>
      <PaneBack />
      <h1 {...stylex.props(st.paneH1)}>
        {pct}% cumplido.
        <br />
        <span {...stylex.props(st.paneH1Span)}>Esta semana. Solo vos lo ves.</span>
      </h1>
      <div {...stylex.props(st.twocol)}>
        <HandRing p={pct / 100} done={doneN} total={tot} />
        <div>
          <div {...stylex.props(ui.label)}>Por workspace</div>
          {ws.map((x) => (
            <div key={x.w.id} {...stylex.props(st.wsbar)}>
              <span>{x.w.name}</span>
              <span {...stylex.props(ui.label)}>
                {x.dn}/{x.tot}
              </span>
              <div {...stylex.props(st.wbar)}>
                <i {...stylex.props(st.wbarI, st.wbarW(x.tot ? (x.dn / x.tot) * 100 : 0), st.wbarBg(x.w.color))} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div {...stylex.props(st.pcols)}>
        <div {...stylex.props(ui.glass, st.pcol)}>
          <div {...stylex.props(st.ph2)}>Cumpliste</div>
          <Li arr={d.map((t) => t.title).concat(s.hist.done)} kind="ok" />
        </div>
        <div {...stylex.props(ui.glass, st.pcol)}>
          <div {...stylex.props(st.ph2)}>No se dio</div>
          <Li arr={s.hist.missed.concat(m.map((t) => t.title))} kind="no" />
          <p {...stylex.props(ui.label, st.noBlame)}>Sin culpa. Lo reprogramamos.</p>
        </div>
        <div {...stylex.props(ui.glass, st.pcol)}>
          <div {...stylex.props(st.ph2)}>Pendientes</div>
          <Li arr={o.map((t) => t.title)} kind="pend" />
        </div>
      </div>
    </>
  );
}
