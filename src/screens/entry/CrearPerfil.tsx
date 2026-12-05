'use client';
import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import AppLogo from '@/components/AppLogo';
import { FUENTES, RUBROS, SRC, USOS } from '@/lib/data';
import { I } from '@/lib/icons';
import type { SrcKey } from '@/state/types';
import { setS, useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { pfApp, pfDone, pfFuente, pfNext, pfPrev, pfRubro, pfUso } from './actions';
import { st } from './entry.styles';
import { ico } from './ico';

const APPS: SrcKey[] = ['wa', 'gcal', 'slack', 'notion'];

type Paso = 0 | 1 | 2 | 3;

// pasoDe() recorta el índice de Crear perfil a 0–3.
function pasoDe(n: number): Paso {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  if (n === 2) return 2;
  return 3;
}

// textoDelBoton() elige Continuar / Conectar / Entrar a Orga según el paso.
function textoDelBoton(i: Paso): string {
  switch (i) {
    case 0:
    case 1:
      return 'Continuar';
    case 2:
      return 'Conectar';
    case 3:
      return 'Entrar a Orga';
    default: {
      const _n: never = i;
      return _n;
    }
  }
}

// cuerpoDelPaso() dibuja las 4 preguntas (nombre/rubro, usos, apps, fuente).
function cuerpoDelPaso(
  i: Paso,
  name: string,
  rubro: string,
  uso: string[],
  apps: string[],
  fuente: string,
): ReactNode {
  switch (i) {
    case 0:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.qH1)}>¿Quién sos?</h1>
          <input
            {...stylex.props(ui.inp, ui.glass, st.pname)}
            placeholder="Tu nombre"
            value={name}
            autoComplete="off"
            onChange={(e) => {
              const v = e.target.value;
              setS((s) => {
                s.profile.name = v;
              });
            }}
          />
          <p {...stylex.props(st.qlab)}>¿A qué te dedicás?</p>
          <div {...stylex.props(ui.chiprow)}>
            {RUBROS.map((r) => (
              <button
                key={r}
                type="button"
                {...stylex.props(ui.chip, rubro === r && ui.chipOn)}
                onClick={() => pfRubro(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </>
      );
    case 1:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.qH1)}>
            ¿Para qué
            <br />
            <span {...stylex.props(ui.h1Span)}>lo vas a usar?</span>
          </h1>
          <div {...stylex.props(st.circles)}>
            {USOS.map(([k, l]) => (
              <button
                key={k}
                type="button"
                {...stylex.props(ui.glass, st.circ, uso.includes(k) && st.circOn)}
                onClick={() => pfUso(k)}
              >
                {l}
              </button>
            ))}
          </div>
          <p {...stylex.props(st.qlab)}>El balanceee que soñaste. Elegí todos los que quieras.</p>
        </>
      );
    case 2:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.qH1)}>
            ¿Qué ocupás
            <br />
            <span {...stylex.props(ui.h1Span)}>para organizarte?</span>
          </h1>
          <div {...stylex.props(st.circles)}>
            {APPS.map((k) => {
              const on = apps.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  {...stylex.props(ui.glass, st.circ, on && st.circOn)}
                  onClick={() => pfApp(k)}
                >
                  {/* Logo real de la app, en blanco; neutro o negro según si está elegida. */}
                  <AppLogo k={k} xstyle={on ? st.sqEntryOn : st.sqEntry} />
                  {SRC[k].name}
                </button>
              );
            })}
          </div>
          <p {...stylex.props(st.qlab)}>Las conectás después, con permiso de cada app.</p>
        </>
      );
    case 3:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.qH1)}>
            ¿Dónde nos
            <br />
            <span {...stylex.props(ui.h1Span)}>conociste?</span>
          </h1>
          <div {...stylex.props(ui.chiprow)}>
            {FUENTES.map((r) => (
              <button
                key={r}
                type="button"
                {...stylex.props(ui.chip, fuente === r && ui.chipOn)}
                onClick={() => pfFuente(r)}
              >
                {r}
              </button>
            ))}
          </div>
        </>
      );
    default: {
      const _n: never = i;
      return _n;
    }
  }
}

// CrearPerfil() son 4 preguntas (nombre y rubro, para qué, qué apps, dónde nos conociste).
export default function CrearPerfil() {
  const i = pasoDe(useS((s) => s.pfI) || 0);
  const name = useS((s) => s.profile.name);
  const rubro = useS((s) => s.profile.rubro);
  const uso = useS((s) => s.profile.uso);
  const apps = useS((s) => s.profile.apps);
  const fuente = useS((s) => s.profile.fuente);
  return (
    <div {...stylex.props(st.qwrap)}>
      <div {...stylex.props(st.qtop)}>
        <button type="button" {...stylex.props(ui.glass, ui.ib)} onClick={pfPrev} aria-label="Atrás">
          {ico(I.back, ui.ibIcon)}
        </button>
        <span {...stylex.props(ui.label)}>
          {i + 1} de 4
        </span>
        <button type="button" {...stylex.props(st.skip)} onClick={pfDone}>
          Saltar
        </button>
      </div>
      <div {...stylex.props(st.qbar)}>
        <i {...stylex.props(st.qbarFill((i + 1) * 25))} />
      </div>
      <div {...stylex.props(st.qbody)}>{cuerpoDelPaso(i, name, rubro, uso, apps, fuente)}</div>
      <div {...stylex.props(st.qfoot)}>
        <button
          type="button"
          {...stylex.props(ui.wbtn, st.pfBtn)}
          onClick={i === 3 ? pfDone : pfNext}
        >
          {textoDelBoton(i)}
        </button>
      </div>
    </div>
  );
}
