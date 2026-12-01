'use client';
import { useLayoutEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, welcomeScribble } from '@/lib/sketch';
import { useS } from '@/state/store';
import { st } from './sketch.styles';
import { afterFonts } from './use-paint';

// WelcomeScribble() mancha/círculo detrás del logo de la bienvenida (propuesta a/b/c).
export function WelcomeScribble({ children }: { children: React.ReactNode }) {
  const opt = useS((s) => (typeof s.brandOpt === 'string' ? s.brandOpt : 'c'));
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
