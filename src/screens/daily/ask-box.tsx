'use client';
import * as stylex from '@stylexjs/stylex';
import { unsure } from '@/lib/core';
import { SRC } from '@/lib/data';
import { assign } from '@/state/actions';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { st } from './daily.styles';

// Cuando Orga no está seguro del workspace, pregunta con estos botones.
export default function AskBox() {
  const s = useS();
  const items = unsure(s);
  if (!items.length) return null;
  return (
    <>
      {items.map((t) => (
        <div key={t.id} {...stylex.props(st.ask)}>
          <div {...stylex.props(st.q)}>
            ✳ <b {...stylex.props(st.qB)}>{t.title}</b>{' '}
            <span {...stylex.props(ui.mu)}>
              · {t.from} por {SRC[t.src].name}. ¿Dónde va?
            </span>
          </div>
          <div {...stylex.props(st.wspick)}>
            {s.workspaces.map((w) => {
              const x = stylex.props(ui.wstag);
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => assign(t.id, w.id)}
                  {...x}
                  style={{ ...x.style, ['--c' as string]: w.color }}
                >
                  {w.name}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
