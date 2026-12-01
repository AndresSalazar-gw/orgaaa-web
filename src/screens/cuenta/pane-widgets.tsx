'use client';
import { cloneElement } from 'react';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import Ring from '@/components/Ring';
import { dayStr, findT, fmt, left, openT, progress, short, vis } from '@/lib/core';
import { useNow } from '@/lib/clock';
import { I } from '@/lib/icons';
import { focusTop } from '@/state/actions';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { st } from './cuenta.styles';
import PaneBack from './pane-back';

// clockSv() hora de El Salvador sin a. m. / p. m. (para el mock del bloqueo).
function clockSv(now: number): string {
  return new Date(now)
    .toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' })
    .replace(/\s?[ap]\.?\s?m\.?/i, '');
}

// PaneWidgets() cómo se vería Orga en el iPhone, la Dynamic Island y la Mac.
export default function PaneWidgets() {
  const s = useS();
  const now = useNow();
  const o = openT(s);
  const all = vis(s);
  const done = all.filter((t) => t.done).length;
  const total = all.length;
  const f = s.focus && findT(s.focus.id, s);
  const ft = f || o[0];
  const clock = clockSv(now);
  const C = 2 * Math.PI * 29;
  const tm = s.focus ? fmt(left(now, s)) : '10:00';
  const p = total ? done / total : 0;

  return (
    <>
      <PaneBack />
      <h1 {...stylex.props(st.paneH1)}>
        Sin abrir la app.
        <br />
        <span {...stylex.props(st.paneH1Span)}>Solo lo siguiente.</span>
      </h1>
      <div {...stylex.props(st.wgrid)}>
        <div {...stylex.props(ui.glass, st.wbox)}>
          <div {...stylex.props(st.wl)}>iPhone · Bloqueo</div>
          <div {...stylex.props(st.lock)}>
            <div {...stylex.props(ui.label)}>{dayStr()}</div>
            <div {...stylex.props(st.clock)}>{clock}</div>
            <div {...stylex.props(st.wrow)}>
              <div {...stylex.props(ui.glass, st.gauge)}>
                <svg viewBox="0 0 66 66" {...stylex.props(st.gaugeSvg)}>
                  <circle cx="33" cy="33" r="29" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="4" />
                  <circle
                    cx="33"
                    cy="33"
                    r="29"
                    fill="none"
                    stroke="#EF7A35"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - p)}
                    transform="rotate(-90 33 33)"
                  />
                </svg>
                {done}/{total}
              </div>
              <div {...stylex.props(ui.glass, st.lrect)}>
                <b {...stylex.props(st.lrectB)}>{ft ? ft.title : 'Todo listo'}</b>
                {ft ? `${ft.min} min` : ''}
              </div>
            </div>
          </div>
        </div>

        <div {...stylex.props(ui.glass, st.wbox)}>
          <div {...stylex.props(st.wl)}>iPhone · Inicio</div>
          <div {...stylex.props(st.homegrid)}>
            <div {...stylex.props(ui.glass, st.wsmall)}>
              <span {...stylex.props(ui.label)}>Ahora</span>
              <div {...stylex.props(st.wsmallT)}>{ft ? ft.title : 'Nada'}</div>
              <div {...stylex.props(st.wsmallFoot)}>
                {cloneElement(I.arrow, stylex.props(st.arrow20))}
                <span>✳</span>
              </div>
            </div>
            <div {...stylex.props(st.wsmall, st.wsmallOr)}>
              <Logo xstyle={st.logo20} />
              <div {...stylex.props(st.wsmallCount)}>
                {done}/{total}
              </div>
            </div>
          </div>
        </div>

        <div {...stylex.props(ui.glass, st.wbox)}>
          <div {...stylex.props(st.wl)}>Dynamic Island</div>
          <div {...stylex.props(st.pillc)}>
            <span {...stylex.props(st.pillcL)}>
              <Ring p={progress(now, s)} />
              {ft ? short(ft.title, 18) : 'Orga'}
            </span>
            <span {...stylex.props(ui.o)}>{tm}</span>
          </div>
          <div {...stylex.props(st.exp)}>
            <span {...stylex.props(ui.label)}>{ft ? ft.title : ''}</span>
            <div {...stylex.props(ui.o, st.expTm)}>{tm}</div>
          </div>
          {s.focus ? null : (
            <button type="button" {...stylex.props(ui.gbtn, ui.glass, st.focusBtn)} onClick={focusTop}>
              Probar 10 min
            </button>
          )}
        </div>

        <div {...stylex.props(ui.glass, st.wbox)}>
          <div {...stylex.props(st.wl)}>Mac · Barra de menú y escritorio</div>
          <div {...stylex.props(st.macmock)}>
            <div {...stylex.props(st.mb)}>
              <span>
                <Logo xstyle={st.logo12} />
              </span>
              <span {...stylex.props(st.isl)}>
                ✳ {ft ? short(ft.title, 18) : 'Listo'}{' '}
                <b {...stylex.props(ui.o)}>{s.focus ? tm : `${done}/${total}`}</b>
              </span>
              <span>{clock}</span>
            </div>
            <div {...stylex.props(st.desk)}>
              <div {...stylex.props(st.dw)}>
                <span {...stylex.props(ui.label)}>Ahora</span>
                <div {...stylex.props(st.dwTitle)}>{ft ? ft.title : 'Nada'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
