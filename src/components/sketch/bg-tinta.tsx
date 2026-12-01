'use client';
import { useLayoutEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, drawBgTinta } from '@/lib/sketch';
import { applyX, st } from './sketch.styles';

// BgTinta() fondo 'Tinta': tachones naranjas suaves. Va dentro de la capa .fx.
export function BgTinta() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const paint = () => {
      clearSketch(box);
      const svg = drawBgTinta(box);
      if (svg) applyX(svg, st.tintasvg);
    };
    paint();
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, []);
  return <div ref={ref} {...stylex.props(st.mm)} />;
}
