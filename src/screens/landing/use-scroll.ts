'use client';
/* =========================================================
   ORGAAA · LANDING · HOOKS DE SCROLL
   - useMenosMovimiento(): true si la persona pidió menos movimiento (prefers-reduced-motion).
   - useVisible(ref): true desde que el elemento entra en pantalla (una sola vez).
   - useProgreso(ref): escribe --p (0→1, cuánto se scrolleó la sección) y --q (lo mismo con
     suavizado, para la escena caos → orden) directo en el estilo del elemento.
     No pasa por React (nada se redibuja al scrollear): el CSS usa calc(var(--q)).
   ========================================================= */
import { useEffect, useState, type RefObject } from 'react';

const MENOS = '(prefers-reduced-motion: reduce)';

export function useMenosMovimiento(): boolean {
  const [menos, setMenos] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(MENOS);
    setMenos(mq.matches);
    const cambio = () => setMenos(mq.matches);
    mq.addEventListener?.('change', cambio);
    return () => mq.removeEventListener?.('change', cambio);
  }, []);
  return menos;
}

export function useVisible(ref: RefObject<Element | null>, { margen = '0px 0px -12% 0px', umbral = 0.15 } = {}): boolean {
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visto) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisto(true);
      return;
    }
    const io = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setVisto(true);
          io.disconnect();
        }
      },
      { rootMargin: margen, threshold: umbral },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, visto, margen, umbral]);
  return visto;
}

// enPantalla(): como useVisible, pero vuelve a false cuando sale (para el botón flotante).
export function useEnPantalla(ref: RefObject<Element | null>): boolean {
  const [en, setEn] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((e) => setEn(e.some((x) => x.isIntersecting)), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return en;
}

const limitar = (x: number) => Math.min(1, Math.max(0, x));
// suave(): curva "ease-in-out" (empieza y termina despacio).
const suave = (x: number) => x * x * (3 - 2 * x);

// desde/hasta: tramo del scroll en el que pasa la transición (de 0 a 1).
export function useProgreso(ref: RefObject<HTMLElement | null>, { desde = 0.08, hasta = 0.7 } = {}): void {
  const menos = useMenosMovimiento();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (menos) {
      el.style.setProperty('--p', '1');
      el.style.setProperty('--q', '1');
      return;
    }
    let pedido = 0;
    const medir = () => {
      pedido = 0;
      const r = el.getBoundingClientRect();
      const recorrido = Math.max(1, r.height - window.innerHeight);
      const p = limitar(-r.top / recorrido);
      el.style.setProperty('--p', p.toFixed(4));
      el.style.setProperty('--q', suave(limitar((p - desde) / (hasta - desde))).toFixed(4));
    };
    const alScroll = () => {
      if (!pedido) pedido = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener('scroll', alScroll, { passive: true });
    window.addEventListener('resize', alScroll);
    return () => {
      window.removeEventListener('scroll', alScroll);
      window.removeEventListener('resize', alScroll);
      if (pedido) cancelAnimationFrame(pedido);
    };
  }, [ref, menos, desde, hasta]);
}
