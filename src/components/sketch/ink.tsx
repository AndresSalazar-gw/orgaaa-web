'use client';
import { createElement, useRef, type ElementType, type HTMLAttributes } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, drawInk, type InkKind } from '@/lib/sketch';
import { st } from './sketch.styles';
import { usePaint } from './use-paint';

export type InkProps = {
  kind: InkKind;
  k: string;
  color?: string;
  as?: 'span' | 'button' | 'b' | 'div';
  xstyle?: stylex.StyleXStyles;
  children?: React.ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, 'color'>;

// Ink() es el tachón de un texto o casilla (subrayado, tachado, círculo, caja).
export function Ink({
  kind,
  k,
  color = '#EF7A35',
  as = 'span',
  xstyle,
  children,
  className,
  style,
  ...rest
}: InkProps) {
  const ref = useRef<HTMLElement>(null);
  usePaint(
    ref,
    (el) => {
      clearSketch(el);
      drawInk(el, kind, k, color);
    },
    [kind, k, color],
  );
  const ours = stylex.props(st.ink, xstyle);
  return createElement(as as ElementType, {
    ...rest,
    ref,
    ...(as === 'button' ? { type: (rest as { type?: string }).type ?? 'button' } : {}),
    className: [ours.className, className].filter(Boolean).join(' ') || undefined,
    style: { ...ours.style, ...style },
    children,
  });
}
