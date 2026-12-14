'use client';
import * as stylex from '@stylexjs/stylex';
import DotAi from '@/components/DotAi';
import Ring from '@/components/Ring';
import AppLogo from '@/components/AppLogo';
import { findT, srcOn, vis } from '@/lib/core';
import { SRC } from '@/lib/data';
import { I } from '@/lib/icons';
import { mensajeATarea, useInboxReal } from '@/lib/whatsapp';
import { openTask, sim } from '@/state/actions';
import { nombreDia } from '@/state/banner';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import { st } from './daily.styles';
import { ico } from './ico';

// Riel derecho: Te escribieron (mensajes), agenda de hoy y avance del día.
export default function Rail() {
  const s = useS();
  const aiLive = useUI((u) => !!u.ai.sample);
  // Con sesión: los mensajes reales de WhatsApp (/api/inbox). Sin sesión: la demo de siempre.
  useInboxReal();
  const real = useUI((u) => u.inboxReal);
  const items = real ? real.slice(0, 5) : s.inbox.filter((m) => srcOn(m.src, s)).slice(0, 5);
  const evs = s.events.filter((e) => e.d === 0 && srcOn(e.src, s) && (s.ws === 'todo' || e.ws === s.ws));
  const all = vis(s);
  const dn = all.filter((t) => t.done).length;
  const tot = all.filter((t) => (!t.moved && !t.luego) || t.done).length;
  const p = tot ? dn / tot : 0;

  return (
    <aside {...stylex.props(st.rail)}>
      <div {...stylex.props(ui.glass, st.panel, st.tarjetaCelular)} data-coach="rail-panel">
        <div {...stylex.props(st.ph)}>
          <span>Te escribieron</span>
          <DotAi on={aiLive} />
        </div>
        {items.length ? (
          items.map((m, i) => {
            // Mensaje real: su tarea (si ya la creaste) está en S.waTareas.
            const taskId = m.taskId ?? (real ? s.waTareas?.[m.id] : undefined) ?? null;
            const t = taskId ? findT(taskId, s) : undefined;
            return (
              <div
                key={m.id}
                {...stylex.props(st.msg, m.fresh && st.msgEnter, i === items.length - 1 && st.msgLast)}
              >
                {/* Logo real de la app que mandó el mensaje. */}
                <AppLogo k={m.src} size="xs" />
                <div {...stylex.props(st.msgB)}>
                  <div {...stylex.props(st.n)}>
                    <span>
                      {m.from} · {m.chat || ''}
                    </span>
                    <span>{m.time}</span>
                  </div>
                  <div {...stylex.props(st.g, m.reading && st.gReading)}>
                    {m.reading ? (
                      <>
                        Orga está leyendo
                        <span {...stylex.props(ui.dots)} />
                      </>
                    ) : (
                      m.gist
                    )}
                  </div>
                </div>
                {m.reading ? null : t ? (
                  // La creó Orga sola (IA): ya está en Hoy (o en el día que dijo el mensaje).
                  <button type="button" onClick={() => openTask(t.id)} {...stylex.props(st.tag)}>
                    {t.done ? '✓' : t.ai ? (t.luego && t.plannedFor ? '✓ ' + nombreDia(t.plannedFor) : '✓ en Hoy') : '→ tarea'}
                  </button>
                ) : real && m.taskId ? (
                  // La tarea existe pero todavía no llegó a este dispositivo.
                  <button type="button" onClick={() => mensajeATarea(m)} {...stylex.props(st.tag)}>
                    ✓ en Hoy
                  </button>
                ) : real ? (
                  // Mensaje real sin tarea todavía: "→ tarea" la crea (en el estado local) y la abre.
                  <button type="button" onClick={() => mensajeATarea(m)} {...stylex.props(st.tag)}>
                    → tarea
                  </button>
                ) : null}
              </div>
            );
          })
        ) : (
          <p {...stylex.props(ui.label)}>
            {real ? 'Todavía no le reenviaste nada a Orga por WhatsApp.' : 'Nada nuevo.'}
          </p>
        )}
        {/* "Simular mensaje" es de la demo: con mensajes reales no va. */}
        {real ? null : (
          <button type="button" onClick={sim} {...stylex.props(ui.gbtn, ui.glass, st.simFull)}>
            {ico(I.plus, ui.gbtnIcon)} Simular mensaje
          </button>
        )}
      </div>
      <div {...stylex.props(ui.glass, st.panel, st.tarjetaCelular)}>
        <div {...stylex.props(st.ph)}>
          <span>Agenda de hoy</span>
          <span>{SRC.gcal.name}</span>
        </div>
        {evs.length ? (
          evs.map((e, i) => (
            <div key={`${e.t}-${e.title}-${i}`} {...stylex.props(st.ev)}>
              <span {...stylex.props(st.evH)}>{e.t}</span>
              <span {...stylex.props(st.evT)}>{e.title}</span>
              {/* Logo real de la app del evento. */}
              <AppLogo k={e.src} size="xs" />
            </div>
          ))
        ) : (
          <p {...stylex.props(ui.label)}>Sin eventos.</p>
        )}
      </div>
      <div {...stylex.props(ui.glass, st.panel, st.tarjetaCelular, st.mini)}>
        <Ring p={p} r={22} sw={5} xstyle={st.miniRing} />
        <div>
          <b {...stylex.props(st.miniB)}>
            {dn} de {tot}
          </b>
          <div {...stylex.props(ui.label)}>cerradas hoy</div>
        </div>
      </div>
    </aside>
  );
}
