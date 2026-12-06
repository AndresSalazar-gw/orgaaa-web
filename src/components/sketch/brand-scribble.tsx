'use client';
import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import * as stylex from '@stylexjs/stylex';
import { brandScribble, clearSketch } from '@/lib/sketch';
import { useS } from '@/state/store';
import { brandOpt } from '@/screens/entry/actions';
import { st } from './sketch.styles';

// BrandScribble() mancha del lado de marca (login, registro, Google). Va dentro de .brandside.
export function BrandScribble() {
  // Misma vista que la bienvenida (Noche por defecto; el viejo 'c' = Manchón cae en Noche).
  const opt = brandOpt(useS((s) => s.brandOpt));
  const path = usePathname() || '';
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const paint = () => {
      clearSketch(box);
      brandScribble(box, opt, path);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(box);
    return () => ro.disconnect();
  }, [opt, path]);
  return <div ref={ref} {...stylex.props(st.bscrib)} />;
}
