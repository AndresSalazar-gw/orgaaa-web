'use client';
import {
  Children,
  cloneElement,
  isValidElement,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import * as stylex from '@stylexjs/stylex';
import { skTabs } from '@/lib/sketch';
import { applyX, st } from './sketch.styles';

// paintTabs() dibuja la línea a mano bajo el botón activo.
function paintTabs(box: HTMLElement, line: HTMLElement, activeKey: string) {
  const act = box.querySelector(`[data-sktab="${CSS.escape(activeKey)}"]`) as HTMLElement | null;
  if (!act) return;
  skTabs(box, act, line);
}

// useSkTabs() alternativa: el contenedor ya existe; busca [data-sktab=activeKey] y dibuja .skline.
export function useSkTabs(containerRef: RefObject<HTMLElement | null>, activeKey: string) {
  useLayoutEffect(() => {
    const box = containerRef.current;
    if (!box) return;
    let line = box.querySelector('[data-skline]') as HTMLElement | null;
    if (!line) {
      line = document.createElement('span');
      line.setAttribute('data-skline', '');
      applyX(line, st.skline);
      box.appendChild(line);
    }
    const run = () => paintTabs(box, line!, activeKey);
    run();
    const act = box.querySelector(`[data-sktab="${CSS.escape(activeKey)}"]`);
    const ro = new ResizeObserver(run);
    ro.observe(box);
    if (act) ro.observe(act);
    return () => ro.disconnect();
  }, [containerRef, activeKey]);
}

// SkTabs() pestañas Hoy | Semana con subrayado a mano que se desliza.
export function SkTabs({ activeKey, children }: { activeKey: string; children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const line = lineRef.current;
    if (!box || !line) return;
    const run = () => paintTabs(box, line, activeKey);
    run();
    const act = box.querySelector(`[data-sktab="${CSS.escape(activeKey)}"]`);
    const ro = new ResizeObserver(run);
    ro.observe(box);
    if (act) ro.observe(act);
    return () => ro.disconnect();
  }, [activeKey, children]);
  return (
    <div ref={boxRef} {...stylex.props(st.sktabs)} data-coach="tabs">
      {Children.map(children, (child) => {
        if (!isValidElement(child)) return child;
        const el = child as ReactElement<{ 'data-sktab'?: string; className?: string; style?: CSSProperties }>;
        const on = el.props['data-sktab'] === activeKey;
        const extra = stylex.props(st.tabBtn, on && st.tabOn);
        return cloneElement(el, {
          className: [el.props.className, extra.className].filter(Boolean).join(' ') || undefined,
          style: { ...el.props.style, ...extra.style },
        });
      })}
      <span ref={lineRef} {...stylex.props(st.skline)} data-skline="" />
    </div>
  );
}
