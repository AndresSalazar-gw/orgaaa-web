'use client';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import AppLogo from '@/components/AppLogo';
import WsIcon from '@/components/WsIcon';
import { srcOn, userName } from '@/lib/core';
import { DIGEST } from '@/lib/data';
import { useS } from '@/state/store';
import type { AppState } from '@/state/types';
import { ui } from '@/styles/ui';
import { setDig, setOut } from './actions';
import { st } from './cuenta.styles';
import PaneBack from './pane-back';

const OUTS: [string, string][] = [
  ['wa', 'WhatsApp'],
  ['mail', 'Correo'],
  ['noti', 'Notificación'],
  ['wid', 'Widget'],
];

const HORA: Record<string, string> = {
  '7am': '7:00',
  '12pm': '12:00',
  '8pm': '20:00',
  '2x': '7:00 y 20:00',
};

// digestData() números del resumen: cerradas, pendientes, mensajes y por workspace.
function digestData(s: AppState) {
  const all = s.tasks.filter((t) => srcOn(t.src, s) && t.ws);
  const d = all.filter((t) => t.done);
  const o = all.filter((t) => !t.done && !t.moved).sort((a, b) => a.prio - b.prio || a.ord - b.ord);
  const m = all.filter((t) => !t.done && t.moved);
  return {
    d,
    o,
    m,
    next: o[0],
    msgs: s.inbox.filter((x) => srcOn(x.src, s)).length,
    byWs: s.workspaces.map((w) => ({ w, n: o.filter((t) => t.ws === w.id).length })).filter((x) => x.n),
  };
}

// PreviewOut() vista previa de cómo te llega el resumen (WA, correo, noti o widget).
function PreviewOut({ out, txt, hr, D }: { out: string; txt: string; hr: string; D: ReturnType<typeof digestData> }) {
  switch (out) {
    case 'wa':
      return (
        <div {...stylex.props(st.pv, st.pvWa)}>
          <div {...stylex.props(st.pvh)}>
            {/* Nuestro ícono de Orga (quien manda el resumen). */}
            <AppLogo k="voz" size="xs" />
            Orga <span {...stylex.props(ui.label)}>· WhatsApp · {hr}</span>
          </div>
          <div {...stylex.props(st.bub)}>{txt}</div>
        </div>
      );
    case 'mail':
      return (
        <div {...stylex.props(st.pv, st.pvMail)}>
          <div {...stylex.props(ui.label, st.pvMailLabel)}>De: Orga · Asunto: Tu día en 4 líneas</div>
          <div {...stylex.props(st.mailbody)}>{txt}</div>
        </div>
      );
    case 'noti':
      return (
        <div {...stylex.props(st.pv, st.pvNoti, ui.glass)}>
          {/* Nuestro ícono de Orga (quien manda el resumen). */}
          <AppLogo k="voz" size="xs" />
          <div>
            <b>Orga</b>
            <br />
            Cerraste {D.d.length}. Ahora: {D.next ? D.next.title : 'nada urgente'}.
          </div>
        </div>
      );
    case 'wid':
      return (
        <div {...stylex.props(st.pv, st.pvWidp)}>
          <Logo xstyle={st.logo22} />
          <div {...stylex.props(st.wbig)}>
            {D.d.length}/{D.d.length + D.o.length}
          </div>
          <div {...stylex.props(ui.label, st.labelInk)}>Ahora: {D.next ? D.next.title : '—'}</div>
        </div>
      );
    default: {
      return (
        <div {...stylex.props(st.pv, st.pvWa)}>
          <div {...stylex.props(st.bub)}>{txt}</div>
        </div>
      );
    }
  }
}

// PaneResumen() cómo y a qué hora te llega el día en 4 líneas.
export default function PaneResumen() {
  const s = useS();
  const D = digestData(s);
  const nm = userName(s);
  const txt = `Buenas, ${nm} ✳\nHoy cerraste ${D.d.length}. Quedan ${D.o.length}${D.m.length ? ` y ${D.m.length} pasó a mañana` : ''}.\nTe llegaron ${D.msgs} mensajes; ya los ordené.\nArrancá con: ${D.next ? D.next.title : 'nada urgente'}.`;
  const hr = HORA[s.digest] ?? '7:00';

  return (
    <>
      <PaneBack />
      <h1 {...stylex.props(st.paneH1)}>
        Tu día,
        <br />
        <span {...stylex.props(st.paneH1Span)}>en 4 líneas.</span>
      </h1>
      <div {...stylex.props(st.statgrid, st.statgrid0)}>
        <div {...stylex.props(ui.glass, st.stat)}>
          <b {...stylex.props(st.statB)}>{D.d.length}</b>
          <span {...stylex.props(st.statSpan)}>cerradas</span>
        </div>
        <div {...stylex.props(ui.glass, st.stat)}>
          <b {...stylex.props(st.statB)}>{D.o.length}</b>
          <span {...stylex.props(st.statSpan)}>quedan</span>
        </div>
        <div {...stylex.props(ui.glass, st.stat)}>
          <b {...stylex.props(st.statB)}>{D.msgs}</b>
          <span {...stylex.props(st.statSpan)}>mensajes leídos</span>
        </div>
      </div>
      <div {...stylex.props(st.twocol, st.twocolMt)}>
        <div>
          <div {...stylex.props(st.sect)}>
            <span>Así te llega</span>
          </div>
          <div {...stylex.props(ui.chiprow, st.chiprowMt)}>
            {OUTS.map(([k, l]) => (
              <button
                type="button"
                key={k}
                {...stylex.props(ui.chip, s.out === k && ui.chipOn)}
                onClick={() => setOut(k)}
              >
                {l}
              </button>
            ))}
          </div>
          <div {...stylex.props(st.sect)}>
            <span>¿A qué hora?</span>
          </div>
          <div {...stylex.props(ui.chiprow, st.chiprowMt)}>
            {DIGEST.map(([k, l]) => (
              <button
                type="button"
                key={k}
                {...stylex.props(ui.chip, s.digest === k && ui.chipOn)}
                onClick={() => setDig(k)}
              >
                {l}
              </button>
            ))}
          </div>
          <div {...stylex.props(st.sect)}>
            <span>Por workspace</span>
          </div>
          {D.byWs.map((x) => (
            <div key={x.w.id} {...stylex.props(ui.glass, st.row)}>
              <WsIcon icon={x.w.icon} color={x.w.color} size="xs" />
              <span {...stylex.props(st.rowT)}>{x.w.name}</span>
              <span {...stylex.props(st.rowM)}>{x.n} pendientes</span>
            </div>
          ))}
        </div>
        <div>
          <div {...stylex.props(st.sect)}>
            <span>Vista previa</span>
          </div>
          <div {...stylex.props(st.previewMt)}>
            <PreviewOut out={s.out} txt={txt} hr={hr} D={D} />
          </div>
        </div>
      </div>
    </>
  );
}
