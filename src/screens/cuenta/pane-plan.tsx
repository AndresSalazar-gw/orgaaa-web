'use client';
import * as stylex from '@stylexjs/stylex';
import { ui } from '@/styles/ui';
import { pro } from './actions';
import { st } from './cuenta.styles';
import PaneBack from './pane-back';

const FREE = ['WhatsApp y Google Calendar', 'Hey Orga: 20 al día', 'Resumen diario', '3 workspaces'];
const PRO = ['Slack, Notion y Gmail', 'Hey Orga sin límite', 'Recap completo', 'Workspaces sin límite'];

// PanePlan() Gratis vs Pro (precios de prueba).
export default function PanePlan() {
  return (
    <>
      <PaneBack />
      <h1 {...stylex.props(st.paneH1)}>
        Tu plan.
        <br />
        <span {...stylex.props(st.paneH1Span)}>Gratis mientras estudiás.</span>
      </h1>
      <div {...stylex.props(st.plans)}>
        <div {...stylex.props(ui.glass, st.plan)}>
          <span {...stylex.props(ui.badge, ui.badgeGhost, st.badgeStart)}>Actual</span>
          <div {...stylex.props(st.pr)}>
            $0 <small {...stylex.props(st.prSmall)}>/ mes</small>
          </div>
          <ul {...stylex.props(st.planUl)}>
            {FREE.map((t) => (
              <li key={t} {...stylex.props(st.planLi)}>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div {...stylex.props(st.plan, st.planPro)}>
          <span {...stylex.props(ui.badge, st.badgePro)}>Pro · propuesta</span>
          <div {...stylex.props(st.pr)}>
            $2.99 <small {...stylex.props(st.prSmall)}>/ mes</small>
          </div>
          <ul {...stylex.props(st.planUl)}>
            {PRO.map((t) => (
              <li key={t} {...stylex.props(st.planLiPro)}>
                {t}
              </li>
            ))}
          </ul>
          <button type="button" {...stylex.props(ui.kbtn)} onClick={pro}>
            Probar Pro
          </button>
        </div>
      </div>
      <p {...stylex.props(ui.fine, st.fineLeft)}>Precios de prueba para validar con usuarios.</p>
    </>
  );
}
