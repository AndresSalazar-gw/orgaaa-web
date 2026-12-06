'use client';
import { useLayoutEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, drawBgTinta } from '@/lib/sketch';
import { applyX, st } from './sketch.styles';

// BgTinta() fondo 'Tinta': un zigzag naranja suave. Llena el recuadro chico que le da Background
// (arriba a la derecha) y se vuelve a dibujar si ese recuadro cambia de tamaño.
export function BgTinta() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const paint = () => {
      clearSketch(box);
      // Tamaño del recuadro (no de la ventana): el dibujo queda adentro de su zona vacía.
      const svg = drawBgTinta(box, box.offsetWidth, box.offsetHeight);
      if (svg) applyX(svg, st.tintasvg);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);
  return <div ref={ref} {...stylex.props(st.mm)} />;
}
