'use client';
import * as stylex from '@stylexjs/stylex';
import Logo from '@/components/Logo';
import { BrandScribble, Ink } from '@/components/sketch';
import { I } from '@/lib/icons';
import { go, type EntryRoute } from '@/lib/routes';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { brandOpt } from './actions';
import { st } from './entry.styles';
import { ico } from './ico';

type BrandSideProps = {
  lead: string;
  accent: string;
  p: string;
  // compacto: Login y Registro en celular (una sola columna, fondo continuo).
  // Trae el botón volver junto al logo y, si se pasa, un subtítulo más corto para celular.
  compacto?: { backTo: EntryRoute; pCelular?: string };
};

// BrandSide() es el lado de marca de las pantallas divididas (login, registro, Google).
export default function BrandSide({ lead, accent, p, compacto }: BrandSideProps) {
  const opt = brandOpt(useS((s) => s.brandOpt));
  const isB = opt === 'b';
  const c = !!compacto;
  return (
    <div
      {...stylex.props(
        st.brandside,
        isB && st.brandsideB,
        c && (isB ? st.brandsideCompactoB : st.brandsideCompacto),
      )}
    >
      {/* La mancha grande del lado de marca: en celular compacto no va (el círculo está en el título). */}
      <span {...stylex.props(c && st.soloEscritorio)}>
        <BrandScribble />
      </span>
      <div {...stylex.props(st.brandTop)}>
        {compacto ? (
          <button
            type="button"
            {...stylex.props(ui.glass, ui.ib, st.backCelular)}
            onClick={() => go(compacto.backTo)}
            aria-label="Volver"
          >
            {ico(I.back, ui.ibIcon)}
          </button>
        ) : null}
        <Logo size="brand" xstyle={isB ? (c ? [st.logoBrandB, st.logoCelularB] : st.logoBrandB) : st.logoBrand} />
      </div>
      <div {...stylex.props(st.big, c && st.bigCompacto)}>
        {lead}
        <br />
        {/* Escritorio (y pantallas no compactas): la segunda línea en gris, como siempre. */}
        <span {...stylex.props(st.bigSpan, isB && st.bigSpanB, c && st.soloEscritorio)}>{accent}</span>
        {/* Celular compacto: la misma línea gris, rodeada con un círculo a mano (como marcada con plumón). */}
        {c ? (
          <span {...stylex.props(st.accentCelular)}>
            <Ink kind="circle" k={'brand-' + accent} xstyle={[st.bigSpan, isB && st.bigSpanCelularB, st.accentInk]}>
              {accent}
            </Ink>
          </span>
        ) : null}
      </div>
      <p {...stylex.props(st.brandP, isB && st.brandPB, c && st.brandPCompacto, c && isB && st.brandPCelularB)}>
        {compacto?.pCelular ? (
          <>
            <span {...stylex.props(st.soloEscritorio)}>{p}</span>
            <span {...stylex.props(st.soloCelular)}>{compacto.pCelular}</span>
          </>
        ) : (
          p
        )}
      </p>
    </div>
  );
}
