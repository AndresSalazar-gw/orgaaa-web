'use client';
import { useLayoutEffect, type DependencyList, type RefObject } from 'react';

// usePaint() corre un dibujo cuando el nodo existe o cambia de tamaño.
export function usePaint(ref: RefObject<HTMLElement | null>, paint: (el: HTMLElement) => void, deps: DependencyList) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = () => paint(el);
    run();
    const ro = new ResizeObserver(run);
    ro.observe(el);
    return () => ro.disconnect();
    // deps las pasa el caller (k, kind, p, opt…)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// afterFonts() espera a que carguen las fuentes (el logo cambia de tamaño) y después dibuja.
export function afterFonts(fn: () => void) {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    void document.fonts.ready.then(fn);
    return;
  }
  fn();
}
