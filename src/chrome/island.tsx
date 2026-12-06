'use client';
import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import Ring from '@/components/Ring';
import AppLogo from '@/components/AppLogo';
import { findT, fmt, progress, short } from '@/lib/core';
import { useNow } from '@/lib/clock';
import { SRC } from '@/lib/data';
import { go, isEntry } from '@/lib/routes';
import { useS } from '@/state/store';
import type { SrcKey } from '@/state/types';
import { useUI } from '@/state/ui';
import { sizes } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';
import { ui } from '@/styles/ui';

const st = stylex.create({
  // .island — Dynamic Island de la web (aviso o temporizador de foco).
  island: {
    position: 'fixed',
    top: { default: '12px', [MQ.phone]: '10px' },
    left: { default: `calc(50% + ${sizes.side} / 2)`, [MQ.phone]: '50%' },
    transform: 'translateX(-50%) scale(0.6)',
    height: '40px',
    minWidth: '120px',
    backgroundColor: '#000',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: '22px',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    paddingTop: 0,
    paddingRight: '16px',
    paddingBottom: 0,
    paddingLeft: '10px',
    fontSize: '13px',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    zIndex: 70,
    opacity: 0,
    pointerEvents: 'none',
    transition: 'all 0.45s cubic-bezier(0.2, 0.9, 0.25, 1.2)',
  },
  // .island.on
  on: {
    opacity: 1,
    transform: 'translateX(-50%) scale(1)',
    pointerEvents: 'auto',
    cursor: 'pointer',
  },
  // body.entry-mode .island / body.brand .island
  hide: {
    display: 'none',
  },
  // .island .l
  l: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
});

// isSrc() confirma que el aviso de la isla trae una app conocida (WA, Slack…).
function isSrc(k: string): k is SrcKey {
  return k in SRC;
}

// Island() actualiza la isla de arriba: mensaje nuevo (flash) o temporizador del foco.
export default function Island() {
  const route = useUI((u) => u.route);
  const flash = useUI((u) => u.flash);
  const focus = useS((s) => s.focus);
  const now = useNow();
  const hidden = isEntry(route);
  const flashOn = flash && now < flash.until;
  const task = focus ? findT(focus.id) : undefined;
  const show = Boolean(flashOn || task);
  const p = progress(now);

  let body: ReactNode = null;
  if (flashOn && flash) {
    body = (
      <>
        <span {...stylex.props(st.l)}>
          {isSrc(flash.src) ? <AppLogo k={flash.src} size="xs" /> : null}
          {short(flash.text, 46)}
        </span>
        <span {...stylex.props(ui.o)}>✳</span>
      </>
    );
  } else if (task && focus) {
    const leftMs = Math.max(0, focus.start + focus.dur - now);
    body = (
      <>
        <span {...stylex.props(st.l)}>
          <Ring p={p} />
          {short(task.title, 28)}
        </span>
        <span {...stylex.props(ui.o)}>{fmt(leftMs)}</span>
      </>
    );
  }

  return (
    <div
      {...stylex.props(st.island, show && st.on, hidden && st.hide)}
      aria-live="polite"
      onClick={() => {
        if (!flashOn && task && !hidden) go('hoy'); // como versión sin React: solo el temporizador lleva a Hoy
      }}
    >
      {body}
    </div>
  );
}
