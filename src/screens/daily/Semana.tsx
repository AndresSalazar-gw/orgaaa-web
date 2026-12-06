'use client';
import * as stylex from '@stylexjs/stylex';
import AppLogo from '@/components/AppLogo';
import { Ink } from '@/components/sketch';
import { openT, srcOn, vis, wsCol } from '@/lib/core';
import { SRC } from '@/lib/data';
import { calDay, openTask } from '@/state/actions';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import DailyBar from './daily-bar';
import { st } from './daily.styles';

// Pantalla Semana: 7 columnas (hoy + 6 días) con eventos y tareas de cada día.
export default function Semana() {
  const s = useS();
  const sel = s.calDay || 0;
  const all = vis(s);
  const dn = all.filter((t) => t.done).length;
  const pending = openT(s).length;
  const moved = vis(s).filter((t) => t.moved && !t.done).length;
  return (
    <>
      <DailyBar tab="semana" />
      <div {...stylex.props(st.head)}>
        <h1 {...stylex.props(ui.h1)}>
          Tu semana.
          <br />
          <span {...stylex.props(ui.h1Span)}>
            {dn} de {all.length} cerradas.
          </span>
        </h1>
      </div>
      <div {...stylex.props(st.weekgrid)}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const d = new Date();
          d.setDate(d.getDate() + i);
          const evs = s.events
            .filter((e) => e.d === i && srcOn(e.src, s) && (s.ws === 'todo' || e.ws === s.ws))
            .sort((a, b) => a.t.padStart(5, '0').localeCompare(b.t.padStart(5, '0')));
          const ts = all.filter((t) => !t.done && t.ws && (t.moved ? 1 : t.day) === i);
          const today = i === 0;
          return (
            <div
              key={i}
              {...stylex.props(ui.glass, st.wcol, i === sel && st.wcolOn)}
              onClick={() => calDay(i)}
            >
              <div {...stylex.props(st.wh)}>
                <span {...stylex.props(st.whSpan)}>
                  {d.toLocaleDateString('es-SV', { weekday: 'short' })}
                </span>
                {today ? (
                  <Ink kind="circle" k="today-wk" as="b" xstyle={st.whBToday}>
                    {d.getDate()}
                  </Ink>
                ) : (
                  <b {...stylex.props(st.whB)}>{d.getDate()}</b>
                )}
              </div>
              {evs.map((e, ei) => {
                const x = stylex.props(st.wi);
                return (
                  <div
                    key={`${e.t}-${e.title}-${ei}`}
                    {...x}
                    style={{ ...x.style, ['--c' as string]: SRC[e.src].color }}
                  >
                    <small {...stylex.props(st.wiSmall)}>
                      {/* Logo real de la app del evento, antes de la hora. */}
                      <AppLogo k={e.src} size="mini" />
                      {e.t} · {SRC[e.src].name}
                    </small>
                    {e.title}
                  </div>
                );
              })}
              {ts.map((t) => {
                const x = stylex.props(st.wi, st.wiTask);
                return (
                  <div
                    key={t.id}
                    {...x}
                    style={{ ...x.style, ['--c' as string]: wsCol(t.ws, s) }}
                    onClick={(e) => {
                      e.stopPropagation();
                      openTask(t.id);
                    }}
                  >
                    <small {...stylex.props(st.wiSmall)}>✳ {t.min} min</small>
                    {t.title}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div {...stylex.props(st.statgrid)}>
        <div {...stylex.props(ui.glass, st.stat)}>
          <b {...stylex.props(st.statB)}>{s.closed}</b>
          <span {...stylex.props(st.statSpan)}>cerradas hoy</span>
        </div>
        <div {...stylex.props(ui.glass, st.stat)}>
          <b {...stylex.props(st.statB)}>{pending}</b>
          <span {...stylex.props(st.statSpan)}>pendientes</span>
        </div>
        <div {...stylex.props(ui.glass, st.stat)}>
          <b {...stylex.props(st.statB)}>{moved}</b>
          <span {...stylex.props(st.statSpan)}>a mañana, sin culpa</span>
        </div>
      </div>
    </>
  );
}
