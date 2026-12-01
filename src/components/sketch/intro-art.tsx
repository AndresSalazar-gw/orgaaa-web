'use client';
import { useLayoutEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { clearSketch, drawArt, type ArtKey } from '@/lib/sketch';
import { applyX, st } from './sketch.styles';

export type IntroArtProps = {
  k: ArtKey;
  color?: string;
  seed?: number;
  variant?: 'donemark' | 'rdeco';
};

// ChaosArt() es el dibujo fijo de la primera pestaña de la intro ("Del caaaaos").
function ChaosArt() {
  return (
    <svg viewBox="0 0 300 200" {...stylex.props(st.art)} aria-hidden="true">
      <path
        {...stylex.props(st.scribPath)}
        d="M30 120c20-60 60 30 30-20s-40 50 10 20 30-70 50-10-60 40-20 30 40-60 20-10-50 30 0 10"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M150 100h18" stroke="#EF7A35" strokeWidth="4" strokeLinecap="round" />
      <path d="M162 92l8 8-8 8" fill="none" stroke="#EF7A35" strokeWidth="4" strokeLinecap="round" />
      {[0, 1, 2].map((i) => (
        <g key={i} {...stylex.props(st.line, st.lineDelay(`${0.6 + i * 0.25}s`))}>
          <circle cx="200" cy={70 + i * 30} r="8" fill="none" stroke="#fff" strokeWidth="2.5" />
          <rect x="216" y={67 + i * 30} width={60 - i * 12} height="6" rx="3" fill="#fff" />
        </g>
      ))}
    </svg>
  );
}

// varianteDe() elige el tamaño extra (daily vacío o recap).
function varianteDe(variant: IntroArtProps['variant']) {
  switch (variant) {
    case 'donemark':
      return st.donemark;
    case 'rdeco':
      return st.rdeco;
    case undefined:
      return null;
    default: {
      const _n: never = variant;
      return _n;
    }
  }
}

// IntroArt() ilustración de la intro (chaos SVG fijo; el resto con rough.js).
export function IntroArt({ k, color, seed, variant }: IntroArtProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (k === 'chaos') return;
    const box = ref.current;
    if (!box) return;
    const paint = () => {
      clearSketch(box);
      drawArt(box);
      const svg = box.querySelector(':scope > svg');
      if (svg) applyX(svg, st.artSvg);
    };
    paint();
  }, [k, color, seed]);
  if (k === 'chaos') return <ChaosArt />;
  return (
    <div
      ref={ref}
      data-art={k}
      data-c={color}
      data-seed={seed == null ? undefined : String(seed)}
      {...stylex.props(st.artRough, varianteDe(variant))}
    />
  );
}
