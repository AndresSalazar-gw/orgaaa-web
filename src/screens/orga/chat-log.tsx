'use client';
import { cloneElement, useEffect, useState, type CSSProperties, type ReactElement, type RefObject } from 'react';
import * as stylex from '@stylexjs/stylex';
import Chk from '@/components/Chk';
import { EXAMPLES } from '@/lib/data';
import { I } from '@/lib/icons';
import { userName, wsCol, wsName } from '@/lib/core';
import { go } from '@/lib/routes';
import { done, openTask } from '@/state/actions';
import { useS } from '@/state/store';
import type { ChatMsg, Task } from '@/state/types';
import { useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import {
  SUGIERE,
  agregarBorrador,
  asDraft,
  chatDrop,
  chatWs,
  enviar,
  idsOf,
  pedirAvisos,
  topOf,
  type ChatDraft,
  type DraftTarea,
} from './chat';
import { st } from './orga.styles';

const VACIO: ChatMsg[] = [];

// Icono() clona un SVG de I con el estilo StyleX (no hay className string).
function Icono({ el, xstyle }: { el: ReactElement; xstyle: stylex.StyleXStyles }) {
  return cloneElement(el, stylex.props(xstyle));
}

// WsTag() dibuja la etiqueta de color del workspace. Si no hay, muestra '¿Dónde va?'.
function WsTag({ id, onClick }: { id: string | null | undefined; onClick?: () => void }) {
  if (!id) {
    return (
      <button type="button" onClick={onClick} {...stylex.props(ui.wstag, ui.wstagAsk)}>
        ¿Dónde va?
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ ['--c' as string]: wsCol(id) } as CSSProperties}
      {...stylex.props(ui.wstag)}
    >
      {wsName(id)}
    </button>
  );
}

// CtaskLive() es una tarjeta de tarea que se lee en vivo: si la cerrás, se ve tachada.
function CtaskLive({ t, n, closing }: { t: Task; n?: number; closing: boolean }) {
  const doneStyle = Boolean(t.done);
  return (
    <div {...stylex.props(st.ctask)}>
      {n != null ? <b {...stylex.props(st.cnum, doneStyle && st.cnumDone)}>{n}</b> : null}
      {n == null ? <Chk size="sm" done={t.done} closing={closing} onClick={() => done(t.id)} /> : null}
      <span
        onClick={() => openTask(t.id)}
        {...stylex.props(st.ctaskTitle, st.ctaskTitleClick, doneStyle && st.ctaskTitleDone)}
      >
        {t.title}
      </span>
      <em {...stylex.props(st.ctaskEm)}>{t.min} min</em>
      {n != null ? <Chk size="sm" done={t.done} closing={closing} onClick={() => done(t.id)} /> : null}
    </div>
  );
}

// DraftRow() es una fila del borrador: título, cuándo, y chip de workspace.
function DraftRow({ t, mi, i, added }: { t: DraftTarea; mi: number; i: number; added: boolean }) {
  return (
    <div {...stylex.props(st.ctask)}>
      <span {...stylex.props(st.ctaskTitle)}>
        {t.titulo}
        {t.cuando ? <em {...stylex.props(st.ctaskEm)}>{` · ${t.cuando}`}</em> : null}
      </span>
      {added ? <WsTag id={t.ws} /> : <WsTag id={t.ws} onClick={() => chatWs(mi, i)} />}
    </div>
  );
}

// DraftCard() muestra las tareas que Orga sacó de tu texto, listas para agregar.
function DraftCard({ d, mi }: { d: ChatDraft; mi: number }) {
  return (
    <div {...stylex.props(st.citems)}>
      {d.tareas.map((t, i) => (
        <DraftRow key={i} t={t} mi={mi} i={i} added={d.added} />
      ))}
      {d.added ? (
        <div {...stylex.props(st.cdone)}>
          ✓ Agregadas a tu día{' '}
          <button type="button" onClick={() => go('hoy')} {...stylex.props(ui.gbtn, ui.glass)}>
            Ver en Hoy
          </button>
        </div>
      ) : (
        <>
          <div {...stylex.props(st.cbtns)}>
            <button type="button" onClick={() => agregarBorrador(mi)} {...stylex.props(ui.wbtn, st.cbtnsWbtn)}>
              Agregar {d.tareas.length}
            </button>
            <button type="button" onClick={() => chatDrop(mi)} {...stylex.props(ui.gbtn, ui.glass)}>
              Descartar
            </button>
          </div>
          <p {...stylex.props(st.draftFine)}>Tocá el workspace para cambiarlo. Orga aprende.</p>
        </>
      )}
    </div>
  );
}

// MsgYo() dibuja un mensaje tuyo (naranja, a la derecha).
function MsgYo({ m }: { m: ChatMsg }) {
  return (
    <div {...stylex.props(st.cm, st.cmYo)}>
      <div {...stylex.props(st.bub, st.bubYo)}>
        {m.voz ? <Icono el={I.mic} xstyle={st.bubYoIcon} /> : null}
        {m.text}
      </div>
    </div>
  );
}

// MsgOrga() dibuja un mensaje de Orga: texto, razón, top 3, tarjetas, borrador y avisos.
function MsgOrga({
  m,
  mi,
  closing,
  canAsk,
  onAvisos,
  tasks,
}: {
  m: ChatMsg;
  mi: number;
  closing: string[];
  canAsk: boolean;
  onAvisos: () => void;
  tasks: Task[];
}) {
  const draft = asDraft(m);
  const ids = idsOf(m)
    .map((id) => tasks.find((x) => x.id === id))
    .filter((t): t is Task => !!t);
  const top = topOf(m)
    .map((id) => tasks.find((x) => x.id === id))
    .filter((t): t is Task => !!t);
  const razon = typeof m.razon === 'string' ? m.razon : '';
  const avisos = m.avisos === true && canAsk;
  return (
    <div {...stylex.props(st.cm)}>
      <span {...stylex.props(st.corb)} />
      <div {...stylex.props(st.bub, st.bubBot)}>
        {m.text}
        {razon ? <p {...stylex.props(st.crazon)}>{razon}</p> : null}
        {top.length ? (
          <div {...stylex.props(st.citems)}>
            {top.map((t, k) => (
              <CtaskLive key={t.id} t={t} n={k + 1} closing={closing.includes(t.id)} />
            ))}
          </div>
        ) : null}
        {ids.length ? (
          <div {...stylex.props(st.citems)}>
            {ids.map((t) => (
              <CtaskLive key={t.id} t={t} closing={closing.includes(t.id)} />
            ))}
          </div>
        ) : null}
        {draft ? <DraftCard d={draft} mi={mi} /> : null}
        {avisos ? (
          <div {...stylex.props(st.cbtns)}>
            <button type="button" onClick={onAvisos} {...stylex.props(ui.gbtn, ui.glass)}>
              Activar avisos
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// Msg() elige la burbuja según quién habló.
function Msg(props: { m: ChatMsg; mi: number; closing: string[]; canAsk: boolean; onAvisos: () => void; tasks: Task[] }) {
  switch (props.m.who) {
    case 'yo':
      return <MsgYo m={props.m} />;
    case 'orga':
      return <MsgOrga {...props} />;
    default: {
      const _n: never = props.m.who;
      return _n;
    }
  }
}

// Sugerencias() muestra los chips del saludo (y el ejemplo largo).
function Sugerencias() {
  const chips = [...SUGIERE, 'Ejemplo: ' + EXAMPLES[0].slice(0, 38) + '…'];
  return (
    <div {...stylex.props(st.csug)}>
      {chips.map((q, i) => (
        <button
          key={q}
          type="button"
          onClick={() => void enviar(i < SUGIERE.length ? q : EXAMPLES[0])}
          {...stylex.props(ui.chip)}
        >
          {q}
        </button>
      ))}
    </div>
  );
}

// Typing() es la burbuja de puntitos mientras Orga piensa.
function Typing() {
  return (
    <div {...stylex.props(st.cm)}>
      <span {...stylex.props(st.corb)} />
      <div {...stylex.props(st.bub, st.bubBot, st.typing)} role="status" aria-label="Orga está pensando…">
        <i {...stylex.props(st.tdot)} />
        <i {...stylex.props(st.tdot, st.tdot2)} />
        <i {...stylex.props(st.tdot, st.tdot3)} />
      </div>
    </div>
  );
}

// ChatLog() arma todos los mensajes. Si no hay ninguno, muestra el saludo y sugerencias.
export default function ChatLog({ logRef }: { logRef: RefObject<HTMLDivElement | null> }) {
  const chat = useS((s) => s.chat ?? VACIO);
  const tasks = useS((s) => s.tasks);
  const nm = useS(userName);
  const busy = useUI((u) => u.orga.busy);
  const err = useUI((u) => u.orga.err);
  const closing = useUI((u) => u.closing);
  const [canAsk, setCanAsk] = useState(false);

  // Puede pedir avisos solo si el navegador todavía no preguntó.
  useEffect(() => {
    setCanAsk(typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default');
  }, [chat]);

  // onAvisos() pide permiso de notificaciones y esconde el botón si ya no aplica.
  async function onAvisos() {
    await pedirAvisos();
    setCanAsk('Notification' in window && Notification.permission === 'default');
  }

  return (
    <div ref={logRef} {...stylex.props(st.log)}>
      <div {...stylex.props(st.cm)}>
        <span {...stylex.props(st.corb)} />
        <div {...stylex.props(st.bub, st.bubBot)}>
          Hola {nm}. Preguntame qué tenés hoy, o contame de corrido todo lo que tenés pendiente y yo lo ordeno.
        </div>
      </div>
      {!chat.length ? <Sugerencias /> : null}
      {chat.map((m, mi) => (
        <Msg key={mi} m={m} mi={mi} closing={closing} canAsk={canAsk} onAvisos={onAvisos} tasks={tasks} />
      ))}
      {busy ? <Typing /> : null}
      {err ? <p {...stylex.props(st.cerr)}>{err}</p> : null}
    </div>
  );
}
