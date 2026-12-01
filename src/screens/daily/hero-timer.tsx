'use client';
import * as stylex from '@stylexjs/stylex';
import { fmt, left, progress } from '@/lib/core';
import { useNow } from '@/lib/clock';
import { useS } from '@/state/store';
import { st } from './daily.styles';

// Muestra mm:ss del foco y se actualiza cada segundo (no redibuja toda la pantalla).
export function HeroTimer() {
  const now = useNow();
  const s = useS();
  return <div {...stylex.props(st.tmr, st.tmrFocus)}>{fmt(left(now, s))}</div>;
}

// Barra de progreso del temporizador de 10 min (0–100 %).
export function HeroBar() {
  const now = useNow();
  const s = useS();
  const pct = progress(now, s) * 100;
  return (
    <div {...stylex.props(st.prog)}>
      <i {...stylex.props(st.progI, st.barW(pct))} />
    </div>
  );
}
