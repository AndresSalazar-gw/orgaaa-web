'use client';
import { useLayoutEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, drawHandRing } from '@/lib/sketch';
import { applyX, st } from './sketch.styles';

// HandRing() anillo de avance a mano de 'Tu progreso' (views-cuenta .handring).
export function HandRing({ p, done, total }: { p: number; done: number; total: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const paint = () => {
      clearSketch(el);
      const svg = drawHandRing(el, p);
      if (svg) applyX(svg, st.hr);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [p]);
  return (
    <div ref={ref} {...stylex.props(st.handring)}>
      <div {...stylex.props(st.center)}>
        <b {...stylex.props(st.centerN)}>{done}</b>
        <span {...stylex.props(st.centerDe)}>de {total}</span>
      </div>
    </div>
  );
}
