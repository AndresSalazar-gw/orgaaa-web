'use client';
import * as stylex from '@stylexjs/stylex';
import { IntroArt, Ink } from '@/components/sketch';
import WsIcon from '@/components/WsIcon';
import { SRC } from '@/lib/data';
import { I } from '@/lib/icons';
import { done, focus, minFoco, openTask, sim, stopFocus } from '@/state/actions';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import type { Task } from '@/state/types';
import { st } from './daily.styles';
import { HeroBar, HeroTimer } from './hero-timer';
import { ico } from './ico';
import WsTag from './ws-tag';

type HeroProps = {
  top: Task | undefined;
};

// Tarjeta 'Ahora': la tarea más importante. Tres estados: vacía, en foco (con temporizador) o normal.
export default function Hero({ top }: HeroProps) {
  const s = useS();
  const closing = useUI((u) => u.closing);
  const f = s.focus ? s.tasks.find((t) => t.id === s.focus!.id) : undefined;
  const w = s.workspaces.find((x) => x.id === s.ws);

  if (!top && w && !s.tasks.some((t) => t.ws === w.id)) {
    const who = [...w.channels, ...w.people].slice(0, 3).join(', ') || 'sus reglas';
    return (
      <div {...stylex.props(ui.glass, st.hero, st.tarjetaCelular, st.heroEmpty)} data-coach="hero">
        <div>
          <WsIcon icon={w.icon} color={w.color} xstyle={st.heroWsico} />
          <h2 {...stylex.props(st.h2)}>{w.name} está listo.</h2>
          <p {...stylex.props(st.tip, st.emptyTip)}>Lo que llegue de {who} va a caer aquí.</p>
          <button type="button" onClick={sim} {...stylex.props(ui.gbtn, ui.glass, st.emptySim)}>
            {ico(I.plus, ui.gbtnIcon)} Simular mensaje
          </button>
        </div>
      </div>
    );
  }

  if (!top) {
    return (
      <div {...stylex.props(ui.glass, st.hero, st.tarjetaCelular, st.heroEmpty)} data-coach="hero">
        <div>
          <IntroArt k="done" variant="donemark" />
          <h2 {...stylex.props(st.h2)}>Todo cerrado.</h2>
          <p {...stylex.props(st.tip, st.emptyTip)}>Descansá. Mañana seguimos.</p>
        </div>
      </div>
    );
  }

  const isClosing = closing.includes(top.id);
  const title = isClosing ? (
    <Ink kind="strike" k={'x-' + top.id} color="#EF7A35">
      {top.title}
    </Ink>
  ) : (
    top.title
  );

  if (f && f.id === top.id) {
    return (
      <div
        {...stylex.props(ui.glass, st.hero, st.tarjetaCelular, isClosing && st.heroClosing)}
        data-coach="hero"
        data-id={top.id}
      >
        <div {...stylex.props(st.hd)}>
          <span {...stylex.props(ui.label)}>
            En foco · {SRC[top.src].name} · {top.from}
          </span>
          <span {...stylex.props(st.hdR)}>{Math.round((s.focus?.dur ?? 600_000) / 60000)} min</span>
        </div>
        <div {...stylex.props(st.body)}>
          <h2 {...stylex.props(st.h2, st.h2Link)} onClick={() => openTask(top.id)}>
            {title}
          </h2>
          <p {...stylex.props(st.tip)}>{top.start}</p>
        </div>
        <HeroTimer />
        <HeroBar />
        <div {...stylex.props(st.ft)}>
          <button
            type="button"
            onClick={() => done(top.id)}
            aria-label="Lo cerré"
            {...stylex.props(st.circBtn, st.circBtnFill)}
          >
            {ico(I.checkL, st.circIcon)}
          </button>
          <button type="button" onClick={stopFocus} {...stylex.props(ui.gbtn, ui.glass)}>
            Pausar
          </button>
          <span {...stylex.props(st.sp)} />
          <span {...stylex.props(ui.label)}>Mirá la isla arriba ↑</span>
        </div>
      </div>
    );
  }

  return (
    <div
      {...stylex.props(ui.glass, st.hero, st.tarjetaCelular, isClosing && st.heroClosing)}
      data-coach="hero"
      data-id={top.id}
    >
      <div {...stylex.props(st.hd)}>
        <span {...stylex.props(ui.label)}>
          Ahora · {SRC[top.src].name} · {top.from}
        </span>
        <span {...stylex.props(st.hdR)}>{top.min} min</span>
      </div>
      <div {...stylex.props(st.body)}>
        <h2 {...stylex.props(st.h2, st.h2Link)} onClick={() => openTask(top.id)}>
          {title}
        </h2>
        <p {...stylex.props(st.tip)}>{top.start}</p>
      </div>
      <div {...stylex.props(st.ft)}>
        <button
          type="button"
          onClick={() => focus(top.id)}
          aria-label={`Empezar ${minFoco(top)} minutos`}
          {...stylex.props(st.circBtn)}
        >
          {ico(I.arrow, st.circIcon)}
        </button>
        <span {...stylex.props(ui.label)}>Empezar {minFoco(top)} min</span>
        <span {...stylex.props(st.sp)} />
        <WsTag id={top.ws} />
        <button type="button" onClick={() => openTask(top.id)} aria-label="Opciones" {...stylex.props(st.star)}>
          ✳
        </button>
      </div>
    </div>
  );
}
