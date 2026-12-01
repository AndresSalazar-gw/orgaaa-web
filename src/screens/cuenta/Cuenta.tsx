'use client';
import * as stylex from '@stylexjs/stylex';
import DotAi from '@/components/DotAi';
import type { AppRoute } from '@/lib/routes';
import { useUI } from '@/state/ui';
import AcctSide from './acct-side';
import { st } from './cuenta.styles';
import PaneConexiones from './pane-conexiones';
import PanePerfil from './pane-perfil';
import PanePlan from './pane-plan';
import PaneProgreso from './pane-progreso';
import PaneResumen from './pane-resumen';
import PaneWidgets from './pane-widgets';
import Recap from './recap';

type PaneKey = 'cuenta' | 'resumen' | 'progreso' | 'conexiones' | 'widgets' | 'plan';

// paneKey() elige el contenido de la derecha (en Recap se ve Progreso detrás).
function paneKey(pane: AppRoute): PaneKey {
  switch (pane) {
    case 'cuenta':
    case 'cuenta-menu':
      return 'cuenta';
    case 'resumen':
      return 'resumen';
    case 'progreso':
    case 'recap':
      return 'progreso';
    case 'conexiones':
      return 'conexiones';
    case 'widgets':
      return 'widgets';
    case 'plan':
      return 'plan';
    case 'hoy':
    case 'semana':
    case 'orga':
    case 'nuevo-workspace':
      return 'cuenta';
    default: {
      const _n: never = pane;
      return _n;
    }
  }
}

// Pane() dibuja la sección de la derecha según la ruta.
function Pane({ k }: { k: PaneKey }) {
  switch (k) {
    case 'cuenta':
      return <PanePerfil />;
    case 'resumen':
      return <PaneResumen />;
    case 'progreso':
      return <PaneProgreso />;
    case 'conexiones':
      return <PaneConexiones />;
    case 'widgets':
      return <PaneWidgets />;
    case 'plan':
      return <PanePlan />;
    default: {
      const _n: never = k;
      return _n;
    }
  }
}

// highlight() qué ítem del menú queda marcado (cuenta-menu no marca ninguno del listado).
function highlight(pane: AppRoute): string {
  return pane === 'cuenta-menu' ? 'cuenta' : pane;
}

// Cuenta() junta la columna izquierda (Spotify) y la sección elegida.
export default function Cuenta({ pane }: { pane: AppRoute }) {
  const menu = pane === 'cuenta-menu';
  const sample = useUI((u) => u.ai.sample);
  const cur = highlight(pane);
  const content = paneKey(pane);

  return (
    <>
      <div {...stylex.props(st.bar)}>
        <span {...stylex.props(st.when)}>Cuenta</span>
        <span {...stylex.props(st.sp)} />
        <DotAi on={!!sample} />
      </div>
      <div {...stylex.props(st.acctgrid)}>
        <div {...stylex.props(!menu && st.acctSideSub)}>
          <AcctSide cur={cur} />
        </div>
        <div {...stylex.props(st.pane, menu && st.paneMenu)}>
          <Pane k={content} />
        </div>
      </div>
      {pane === 'recap' ? <Recap /> : null}
    </>
  );
}
