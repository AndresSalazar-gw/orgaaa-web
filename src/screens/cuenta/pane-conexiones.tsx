'use client';
import * as stylex from '@stylexjs/stylex';
import AppLogo from '@/components/AppLogo';
import { CONNECT, SRC } from '@/lib/data';
import { go } from '@/lib/routes';
import { useEstadoWa } from '@/lib/whatsapp';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import type { SrcKey } from '@/state/types';
import { ui } from '@/styles/ui';
import { connect } from './actions';
import { st } from './cuenta.styles';
import PaneBack from './pane-back';

const APPS: SrcKey[] = ['wa', 'gcal', 'slack', 'notion', 'gmail'];

const HOW = [
  'Tocás Conectar y la app te pide permiso.',
  'Elegís qué puede leer: canales, páginas o calendarios.',
  'Orga solo lee. Nunca responde por vos.',
  'Lo desconectás cuando querás.',
];

// tileFoot() pie de cada app: badge de fase, Conectar, o Conectado + Elegir/Ver.
function TileFoot({ k }: { k: SrcKey }) {
  const sources = useS((s) => s.sources);
  const wa = useUI((u) => u.wa);
  const c = CONNECT[k];
  const on = sources[k];
  if (!c) return null;
  // WhatsApp real (con sesión): "Vincular" o "Vinculado ✓ ···1234".
  if (k === 'wa' && wa.modo === 'real') {
    return wa.vinculado ? (
      <>
        <span {...stylex.props(st.pillOn)}>Vinculado ✓ ···{wa.ultimos4}</span>
        <span {...stylex.props(st.sp)} />
        <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={() => connect(k)}>
          Ver
        </button>
      </>
    ) : (
      <>
        <button type="button" {...stylex.props(ui.wbtn, st.connectBtn)} onClick={() => connect(k)}>
          Vincular
        </button>
        <span {...stylex.props(ui.label, st.mlAuto)}>{c.fase}</span>
      </>
    );
  }
  switch (c.how) {
    case 'soon':
      return <span {...stylex.props(ui.badge, ui.badgeGhost)}>{c.fase}</span>;
    case 'number':
    case 'oauth':
      if (on) {
        return (
          <>
            <span {...stylex.props(st.pillOn)}>Conectado</span>
            <span {...stylex.props(st.sp)} />
            <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={() => connect(k)}>
              {c.pick ? 'Elegir' : 'Ver'}
            </button>
          </>
        );
      }
      return (
        <>
          <button type="button" {...stylex.props(ui.wbtn, st.connectBtn)} onClick={() => connect(k)}>
            Conectar
          </button>
          <span {...stylex.props(ui.label, st.mlAuto)}>{c.fase}</span>
        </>
      );
    default: {
      const _n: never = c.how;
      return _n;
    }
  }
}

// Tile() una app en la grilla de conexiones (WA, Calendar, Slack…).
function Tile({ k }: { k: SrcKey }) {
  const sources = useS((s) => s.sources);
  const c = CONNECT[k];
  const on = !!sources[k];
  if (!c) return null;
  const howLabel =
    c.how === 'number' ? 'Número de Orga' : c.by ? `Permiso de ${c.by}` : '';
  return (
    <div {...stylex.props(ui.glass, st.ctile, !on && st.ctileOff)}>
      <div {...stylex.props(st.ctileH)}>
        {/* Logo real de la app (antes: cuadrito con siglas). */}
        <AppLogo k={k} />
        {howLabel ? <span {...stylex.props(ui.label)}>{howLabel}</span> : null}
      </div>
      <div>
        <div {...stylex.props(st.ctileNm)}>{SRC[k].name}</div>
        <div {...stylex.props(st.ctileSt)}>{c.desc}</div>
      </div>
      <div {...stylex.props(st.ctileFt)}>
        <TileFoot k={k} />
      </div>
    </div>
  );
}

// PaneConexiones() cada app con su forma de conectarse y en qué fase entra.
export default function PaneConexiones() {
  // Con sesión, averigua si WhatsApp está vinculado (sin sesión queda en demo).
  useEstadoWa();
  return (
    <>
      <PaneBack />
      <h1 {...stylex.props(st.paneH1)}>
        Orga lee.
        <br />
        <span {...stylex.props(st.paneH1Span)}>Vos seguís igual.</span>
      </h1>
      <div {...stylex.props(st.cgrid)}>
        {APPS.map((k) => (
          <Tile key={k} k={k} />
        ))}
        <div {...stylex.props(ui.glass, st.ctile)}>
          <div {...stylex.props(st.ctileH)}>
            {/* Nuestro ícono de Orga (el garabato sobre naranja). */}
            <AppLogo k="voz" />
            <span {...stylex.props(ui.label)}>Micrófono</span>
          </div>
          <div>
            <div {...stylex.props(st.ctileNm)}>Hey Orga</div>
            <div {...stylex.props(st.ctileSt)}>Le hablás y ordena. Solo te escucha cuando lo llamás.</div>
          </div>
          <div {...stylex.props(st.ctileFt)}>
            <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={() => go('orga')}>
              Probar
            </button>
          </div>
        </div>
      </div>
      <div {...stylex.props(st.how)}>
        {HOW.map((t, i) => (
          <div key={t} {...stylex.props(ui.glass, st.howDiv)}>
            <b {...stylex.props(st.howB)}>{i + 1}</b>
            {t}
          </div>
        ))}
      </div>
    </>
  );
}
