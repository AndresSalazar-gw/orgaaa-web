'use client';
import { useLayoutEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, welcomeScribble } from '@/lib/sketch';
import { useS } from '@/state/store';
import { brandOpt } from '@/screens/entry/actions';
import { st } from './sketch.styles';
import { afterFonts } from './use-paint';

// WelcomeScribble() mancha/círculo detrás del logo de la bienvenida (propuesta a/b/c).
export function WelcomeScribble({ children }: { children: React.ReactNode }) {
  // Misma vista que la bienvenida (Noche por defecto; el viejo 'c' = Manchón cae en Noche).
  const opt = brandOpt(useS((s) => s.brandOpt));
  const scribRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = scribRef.current;
    const lg = logoRef.current;
    if (!box || !lg) return;
    const paint = () => {
      clearSketch(box);
      welcomeScribble(box, lg, opt);
    };
    afterFonts(paint);
    const ro = new ResizeObserver(paint);
    ro.observe(lg);
    return () => ro.disconnect();
  }, [opt]);
  return (
    <div {...stylex.props(st.wlogo)}>
      <div ref={scribRef} {...stylex.props(st.scrib)} />
      <div ref={logoRef} {...stylex.props(st.logoLayer)}>
        {children}
      </div>
    </div>
  );
}
