'use client';
import { useEffect, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { useUI } from '@/state/ui';
import { MQ } from '@/styles/media.stylex';

const st = stylex.create({
  // .toast — mensajito blanco abajo.
  toast: {
    position: 'fixed',
    left: '50%',
    bottom: { default: '28px', [MQ.phone]: '96px' },
    transform: 'translate(-50%, 30px)',
    backgroundColor: '#fff',
    color: '#111',
    padding: '12px 20px',
    borderRadius: '99px',
    fontSize: '14px',
    fontWeight: 600,
    opacity: 0,
    pointerEvents: 'none',
    transition: 'all 0.3s',
    zIndex: 90,
    whiteSpace: 'nowrap',
  },
  // .toast.on
  on: {
    opacity: 1,
    transform: 'translate(-50%, 0)',
  },
});

// Toast() muestra el aviso de UI().toast y anima la entrada cada vez que cambia n.
export default function Toast() {
  const toast = useUI((u) => u.toast);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (toast) {
      setMsg(toast.msg);
      const id = requestAnimationFrame(() => setOn(true));
      return () => cancelAnimationFrame(id);
    }
    setOn(false);
    return undefined;
  }, [toast]);

  return (
    <div {...stylex.props(st.toast, on && st.on)} role="status">
      {msg}
    </div>
  );
}
