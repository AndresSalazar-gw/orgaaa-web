'use client';
import { cloneElement, useEffect, useRef, type FormEvent, type ReactElement } from 'react';
import * as stylex from '@stylexjs/stylex';
import DotAi from '@/components/DotAi';
import { I } from '@/lib/icons';
import { useS } from '@/state/store';
import { setUI, UI, useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import ChatLog from './chat-log';
import OrgaAvatar from './orga-avatar';
import { chatClear, chatLabel, chatMic, enviar } from './chat';
import { st } from './orga.styles';

const VACIO: unknown[] = [];

// Icono() clona un SVG de I con el estilo StyleX (no hay className string).
function Icono({ el, xstyle }: { el: ReactElement; xstyle: stylex.StyleXStyles }) {
  return cloneElement(el, stylex.props(xstyle));
}

// Vbars() son las barritas de onda del micrófono cuando Orga está escuchando.
function Vbars() {
  return (
    <span {...stylex.props(st.vbars)}>
      <b {...stylex.props(st.vbar)} />
      <b {...stylex.props(st.vbar, st.vbar2)} />
      <b {...stylex.props(st.vbar, st.vbar3)} />
      <b {...stylex.props(st.vbar, st.vbar4)} />
    </span>
  );
}

// Orga() es la pantalla de chat: encabezado, conversación y la barra para escribir.
export default function Orga() {
  const chatLen = useS((s) => (s.chat ?? VACIO).length);
  const listening = useUI((u) => u.orga.listening);
  const busy = useUI((u) => u.orga.busy);
  const partial = useUI((u) => u.orga.partial);
  const claude = useUI((u) => u.orga.claude);
  const sample = useUI((u) => u.ai.sample);
  const logRef = useRef<HTMLDivElement>(null);

  // chatAfter: después de cada mensaje (o mientras piensa), baja al último.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [chatLen, busy, partial, listening]);

  // onSubmit manda lo escrito y vacía la barra (igual que el form data-form="chat").
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const t = UI().orga.partial;
    setUI((u) => {
      u.orga.partial = '';
    });
    void enviar(t);
  }

  const label = chatLabel({ listening, busy, partial, err: '', claude });
  const on = claude || !!sample;

  return (
    <div {...stylex.props(st.chat)}>
      <div {...stylex.props(st.hd)}>
        <OrgaAvatar grande />
        <div>
          <b {...stylex.props(st.hdName)}>Orga</b>
          <span {...stylex.props(ui.label)}>{label}</span>
        </div>
        <span {...stylex.props(st.sp)} />
        <DotAi mini on={on} />
        {chatLen ? (
          <button type="button" onClick={chatClear} {...stylex.props(ui.gbtn, ui.glass, st.nuevaCharla)}>
            Nueva charla
          </button>
        ) : null}
      </div>
      <ChatLog logRef={logRef} />
      <form {...stylex.props(ui.glass, st.chatIn)} onSubmit={onSubmit}>
        <button
          type="button"
          onClick={chatMic}
          aria-label={listening ? 'Parar' : 'Hablar'}
          {...stylex.props(st.roundBtn, st.cmic, listening && st.cmicOn)}
        >
          {listening ? <Vbars /> : <Icono el={I.mic} xstyle={st.btnIcon} />}
        </button>
        <input
          id="chatIn"
          autoComplete="off"
          placeholder={listening ? 'Te escucho…' : 'Escribile a Orga…'}
          value={partial}
          onChange={(e) =>
            setUI((u) => {
              u.orga.partial = e.target.value;
            })
          }
          {...stylex.props(st.chatInput)}
        />
        <button type="submit" aria-label="Enviar" {...stylex.props(st.roundBtn, st.csend)}>
          <Icono el={I.arrow} xstyle={st.btnIcon} />
        </button>
      </form>
    </div>
  );
}
