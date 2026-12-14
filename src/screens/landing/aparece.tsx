'use client';
import { useRef, type ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Ink } from '@/components/sketch';
import type { InkKind } from '@/lib/sketch';
import { st } from './landing.styles';
import { useVisible } from './use-scroll';

const caja = stylex.create({ s: { position: 'relative', display: 'inline-block' } });

type ApareceProps = {
  children: ReactNode;
  delay?: number;
  xstyle?: stylex.StyleXStyles;
  as?: 'div' | 'li' | 'article';
};

// Aparece() sube y aparece suave cuando entra en pantalla (quieto si se pidió menos movimiento).
export function Aparece({ children, delay = 0, xstyle, as: Tag = 'div' }: ApareceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const visto = useVisible(ref);
  return (
    <Tag ref={ref as never} {...stylex.props(st.rev, visto && st.revOn, delay > 0 && st.delay(delay), xstyle)}>
      {children}
    </Tag>
  );
}

type TrazoProps = { kind: InkKind; k: string; color?: string; xstyle?: stylex.StyleXStyles; children: ReactNode };

// Trazo() es un garabato de rough.js (subrayado, círculo…) que se dibuja recién cuando se ve.
export function Trazo({ kind, k, color, xstyle, children }: TrazoProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useVisible(ref, { umbral: 0.6 });
  return (
    <span ref={ref} {...stylex.props(caja.s)}>
      {visto ? (
        <Ink kind={kind} k={'landing-' + k} color={color} xstyle={xstyle}>
          {children}
        </Ink>
      ) : (
        <span {...stylex.props(xstyle)}>{children}</span>
      )}
    </span>
  );
}
