'use client';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import { BrandScribble } from '@/components/sketch';
import { useS } from '@/state/store';
import { brandOpt } from './actions';
import { st } from './entry.styles';

type BrandSideProps = {
  lead: string;
  accent: string;
  p: string;
};

// BrandSide() es el lado de marca de las pantallas divididas (login, registro, Google).
export default function BrandSide({ lead, accent, p }: BrandSideProps) {
  const opt = brandOpt(useS((s) => s.brandOpt));
  const isB = opt === 'b';
  return (
    <div {...stylex.props(st.brandside, isB && st.brandsideB)}>
      <BrandScribble />
      <Logo size="brand" xstyle={isB ? st.logoBrandB : st.logoBrand} />
      <div {...stylex.props(st.big)}>
        {lead}
        <br />
        <span {...stylex.props(st.bigSpan, isB && st.bigSpanB)}>{accent}</span>
      </div>
      <p {...stylex.props(st.brandP, isB && st.brandPB)}>{p}</p>
    </div>
  );
}
