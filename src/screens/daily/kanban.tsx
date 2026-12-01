'use client';
import { useState, type DragEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import Chk from '@/components/Chk';
import { Ink } from '@/components/sketch';
import { findT, openT, vis, wsCol } from '@/lib/core';
import { done, moveTo, openTask } from '@/state/actions';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import type { Task } from '@/state/types';
import { st } from './daily.styles';

type ColKey = 'todo' | 'focus' | 'done' | 'manana';
type CardSt = '' | 'focus' | 'done';

const COLS: Array<[ColKey, string, CardSt]> = [
  ['todo', 'Por hacer', ''],
  ['focus', 'En foco', 'focus'],
  ['done', 'Hecho', 'done'],
  ['manana', 'Mañana', ''],
];

// Vista Kanban: 4 columnas. draggable permite arrastrar las tarjetas hasta moveTo().
export default function Kanban() {
  const s = useS();
  const closing = useUI((u) => u.closing);
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<ColKey | null>(null);

  const o = openT(s);
  const f = s.focus ? findT(s.focus.id, s) : undefined;
  const foco = f && !f.done ? [f] : [];
  const todo = o.filter((t) => !foco.includes(t));
  const hecho = vis(s).filter((t) => t.done);
  const man = vis(s).filter((t) => !t.done && t.moved);
  const byCol: Record<ColKey, Task[]> = { todo, focus: foco, done: hecho, manana: man };

  // Guarda el id de la tarjeta que se está arrastrando.
  function onDragStart(e: DragEvent<HTMLDivElement>, id: string) {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDragId(id);
  }

  // Limpia el arrastre y el resalte de columna.
  function onDragEnd() {
    setDragId(null);
    setOver(null);
  }

  // Marca la columna destino mientras se arrastra por encima.
  function onDragOver(e: DragEvent<HTMLDivElement>, k: ColKey) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (over !== k) setOver(k);
  }

  // Suelta la tarjeta y llama moveTo() según la columna.
  function onDrop(e: DragEvent<HTMLDivElement>, k: ColKey) {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    setOver(null);
    setDragId(null);
    if (id) moveTo(id, k);
  }

  return (
    <div {...stylex.props(st.kan)}>
      {COLS.map(([k, name, cardSt]) => {
        const arr = byCol[k];
        return (
          <div
            key={k}
            {...stylex.props(st.kcol, over === k && st.kcolOver)}
            onDragOver={(e) => onDragOver(e, k)}
            onDrop={(e) => onDrop(e, k)}
          >
            <div {...stylex.props(st.kh)}>
              <span>
                {k === 'done' ? (
                  <Ink kind="under" k="kh-done">
                    {name}
                  </Ink>
                ) : (
                  name
                )}
              </span>
              <span>{arr.length}</span>
            </div>
            {arr.length
              ? arr.map((t) => (
                  <KanbanCard
                    key={t.id}
                    t={t}
                    cardSt={cardSt}
                    closing={closing.includes(t.id)}
                    dragging={dragId === t.id}
                    onDragStart={(e) => onDragStart(e, t.id)}
                    onDragEnd={onDragEnd}
                  />
                ))
              : (
                  <div {...stylex.props(st.kempty)}>Soltá aquí</div>
                )}
          </div>
        );
      })}
    </div>
  );
}

type KanbanCardProps = {
  t: Task;
  cardSt: CardSt;
  closing: boolean;
  dragging: boolean;
  onDragStart: (e: DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
};

// Tarjeta del Kanban: título, minutos y check (o ✓ si ya está hecha).
function KanbanCard({ t, cardSt, closing, dragging, onDragStart, onDragEnd }: KanbanCardProps) {
  const s = useS();
  const strike = cardSt === 'done' || closing;
  const k = cardSt === 'done' ? 'k-' + t.id : 'x-' + t.id;
  const title = strike ? (
    <Ink kind="strike" k={k} color="#EF7A35">
      {t.title}
    </Ink>
  ) : (
    t.title
  );
  return (
    <div
      {...stylex.props(
        ui.glass,
        st.kc,
        cardSt === 'focus' && st.kcFocus,
        cardSt === 'done' && st.kcDone,
        dragging && st.kcDragging,
      )}
      draggable
      data-id={t.id}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
    >
      <div {...stylex.props(st.kt)} onClick={() => openTask(t.id)}>
        {title}
      </div>
      <div {...stylex.props(st.km)}>
        <span>
          <i {...stylex.props(st.kmDot(wsCol(t.ws, s)))} />
          {t.min} min · {t.due}
        </span>
        {cardSt !== 'done' ? (
          <Chk size="sm" closing={closing} onClick={() => done(t.id)} label="Hecha" />
        ) : (
          <span {...stylex.props(ui.o)}>✓</span>
        )}
      </div>
    </div>
  );
}
