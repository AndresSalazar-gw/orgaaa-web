'use client';
import * as stylex from '@stylexjs/stylex';
import Av from '@/components/Av';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { ui } from '@/styles/ui';
import { googlePick } from './actions';
import BrandSide from './brand-side';
import { st } from './entry.styles';
import FormSide from './form-side';
import { ico } from './ico';

const ANDREA = 'Andrea Martínez';
const ANDREA_MAIL = 'andrea.m@gmail.com';

// Google() es el selector de cuenta de Google (simulado).
export default function Google() {
  return (
    <div {...stylex.props(st.split)}>
      <BrandSide
        lead="Un toque"
        accent="y listo."
        p="Solo pedimos tu nombre y correo. Lo demás lo conectás vos, cuando querás."
      />
      <FormSide backTo="registro">
        <h1 {...stylex.props(ui.h1, st.formH1)}>
          Entrá con
          <br />
          <span {...stylex.props(ui.h1Span)}>Google.</span>
        </h1>
        <div {...stylex.props(ui.glass, st.gacc)}>
          <div {...stylex.props(ui.label, st.gaccLabel)}>Elegí una cuenta</div>
          <button
            type="button"
            {...stylex.props(st.accrow)}
            onClick={() => googlePick(ANDREA, ANDREA_MAIL)}
          >
            <Av name={ANDREA} xstyle={st.accAvOrange} />
            <span {...stylex.props(st.accGrow)}>
              <b>{ANDREA}</b>
              <br />
              <span {...stylex.props(ui.label)}>{ANDREA_MAIL}</span>
            </span>
            {ico(I.arrow, st.accArrow)}
          </button>
          <button type="button" {...stylex.props(st.accrow)} onClick={() => go('registro')}>
            <span {...stylex.props(st.accAvPlus)}>+</span>
            <span {...stylex.props(st.accGrow)}>Usar otra cuenta</span>
          </button>
        </div>
        <div {...stylex.props(st.perm)}>
          <div {...stylex.props(st.permItem)}>
            <span {...stylex.props(st.permCheck)}>✓</span>
            Tu nombre y foto
          </div>
          <div {...stylex.props(st.permItem)}>
            <span {...stylex.props(st.permCheck)}>✓</span>
            Tu correo
          </div>
        </div>
        <p {...stylex.props(ui.fine, st.fineLeft)}>
          No leemos tu Gmail ni tu Calendar sin que lo conectés aparte.
        </p>
      </FormSide>
    </div>
  );
}
