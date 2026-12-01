'use client';
import * as stylex from '@stylexjs/stylex';
import { shareTo } from './actions';
import { st } from './cuenta.styles';

const OPTS: [string, string, string][] = [
  ['IG', 'Stories', '#E1306C'],
  ['WA', 'WhatsApp', '#25D366'],
  ['TT', 'TikTok', '#111'],
  ['X', 'X', '#333'],
  ['🔗', 'Copiar link', '#444'],
  ['⬇', 'Guardar', '#444'],
];

// ShareModal() opciones para compartir el Recap (Stories, WhatsApp, copiar link…).
export default function ShareModal(_props?: Record<string, unknown>) {
  return (
    <>
      <h3 {...stylex.props(st.shareH3)}>Compartir tu Recap</h3>
      <div {...stylex.props(st.sgrid)}>
        {OPTS.map(([i, l, c]) => (
          <button type="button" key={l} {...stylex.props(st.sopt)} onClick={() => shareTo(l)}>
            <span {...stylex.props(st.soptIco, st.soptBg(c))}>{i}</span>
            {l}
          </button>
        ))}
      </div>
    </>
  );
}
