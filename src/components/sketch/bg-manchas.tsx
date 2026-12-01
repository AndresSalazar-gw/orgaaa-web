'use client';
import { useLayoutEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, drawBgManchas } from '@/lib/sketch';
import { applyX, st } from './sketch.styles';

// BgManchas() fondo 'Manchas': manchas de tinta naranja. Va dentro de la capa .fx.
export function BgManchas() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const paint = () => {
      clearSketch(box);
      const svg = drawBgManchas(box);
      if (svg) applyX(svg, st.mmsvg);
    };
    paint();
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, []);
  return <div ref={ref} {...stylex.props(st.mm)} />;
}
