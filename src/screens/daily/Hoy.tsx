'use client';
import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Ink } from '@/components/sketch';
import { findT, openT, vis } from '@/lib/core';
import { more } from '@/state/actions';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import BannerOrga from './banner-orga';
import DailyBar from './daily-bar';
import { st } from './daily.styles';
import Hero from './hero';
import Kanban from './kanban';
import Libreta from './libreta';
import Rail from './rail';
import Row from './row';

// Pantalla Hoy. Según S.view muestra Tarjetas, Kanban o Libreta.
export default function Hoy() {
  const s = useS();
  if (s.view === 'kanban') {
    return (
      <>
        <DailyBar tab="hoy" />
        <div {...stylex.props(st.head)}>
          <h1 {...stylex.props(ui.h1)}>
            Arrastrá.
            <br />
            <span {...stylex.props(ui.h1Span)}>Orga se acuerda.</span>
          </h1>
        </div>
        <BannerOrga />
        <Kanban />
      </>
    );
  }
  if (s.view === 'libreta') {
    return (
      <>
        <DailyBar tab="hoy" />
        <div {...stylex.props(st.daily, st.dailyLibreta)}>
          <div {...stylex.props(st.dailyCol)}>
            <BannerOrga />
            <Libreta />
          </div>
          <Rail />
        </div>
      </>
    );
  }
  return <HoyCards />;
}

// Vista Tarjetas: Ahora + Después + A mañana + Cerraste, con el riel a la derecha.
function HoyCards() {
  const s = useS();
  const o = openT(s);
  const focused = s.focus ? findT(s.focus.id, s) : undefined;
  const top = focused && !focused.done ? focused : o[0];
  const rest = o.filter((t) => t !== top);
  const nx = s.showMore ? rest : rest.slice(0, 4);
  const now = o.filter((t) => t.prio === 1).length;
  const moved = vis(s).filter((t) => !t.done && t.moved);
  const dn = vis(s).filter((t) => t.done);
  // "Cerraste" empieza plegado cada vez que entrás: lo hecho no compite con lo que falta.
  const [verCerradas, setVerCerradas] = useState(false);
  return (
    <>
      <DailyBar tab="hoy" />
      <div {...stylex.props(st.daily)}>
        <div {...stylex.props(st.dailyCol)}>
          <div {...stylex.props(st.head)}>
            <h1 {...stylex.props(ui.h1)}>
              {now ? (
                <>
                  <Ink kind="under" k={'h1-' + now}>
                    {now} {now === 1 ? 'cosa' : 'cosas'}
                  </Ink>{' '}
                  hoy.
                </>
              ) : (
                'Día tranqui.'
              )}
              <br />
              <span {...stylex.props(ui.h1Span)}>Lo demás espera.</span>
            </h1>
          </div>
          {/* Orga creó una tarea sola desde WhatsApp: se puede corregir en un toque. */}
          <BannerOrga />
          <div {...stylex.props(st.heroWrap)}>
            <Hero top={top} />
          </div>
          {nx.length ? (
            <>
              <div {...stylex.props(st.sect)}>
                <span>Después</span>
                {rest.length > 4 ? (
                  <button type="button" onClick={more} {...stylex.props(st.sectBtn)}>
                    {s.showMore ? 'Ocultar' : '+' + (rest.length - 4) + ' más'}
                  </button>
                ) : null}
              </div>
              {nx.map((t) => (
                <Row key={t.id} t={t} kind="open" />
              ))}
            </>
          ) : null}
          {moved.length ? (
            <>
              <div {...stylex.props(st.sect)}>
                <span>A mañana, sin culpa</span>
              </div>
              {moved.map((t) => (
                <Row key={t.id} t={t} kind="moved" />
              ))}
            </>
          ) : null}
          {dn.length ? (
            <>
              <button
                type="button"
                {...stylex.props(st.cerraste)}
                aria-expanded={verCerradas}
                onClick={() => setVerCerradas((v) => !v)}
              >
                <span>Cerraste</span>
                <span>
                  {dn.length}
                  <span {...stylex.props(st.cerrasteFlecha, verCerradas && st.cerrasteFlechaAbierta)} aria-hidden="true">
                    ›
                  </span>
                </span>
              </button>
              {verCerradas ? dn.map((t) => <Row key={t.id} t={t} kind="done" />) : null}
            </>
          ) : null}
        </div>
        <Rail />
      </div>
    </>
  );
}
