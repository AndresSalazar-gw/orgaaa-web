'use client';
import type { ReactNode } from 'react';
import * as stylex from '@stylexjs/stylex';
import AppLogo from '@/components/AppLogo';
import { FUENTES, RUBROS, SRC, USOS } from '@/lib/data';
import { I } from '@/lib/icons';
import type { SrcKey, Workspace } from '@/state/types';
import { setS, useS } from '@/state/store';
import { ui } from '@/styles/ui';
import {
  pfApp,
  pfDone,
  pfEspacio,
  pfEspaciosCrear,
  pfEspaciosSaltar,
  pfFuente,
  pfNext,
  pfPrev,
  pfRubro,
  pfUso,
  sugerenciasEspacios,
  ULTIMO_PASO,
  yaTiene,
} from './actions';
import { st } from './entry.styles';
import { ico } from './ico';

const APPS: SrcKey[] = ['wa', 'gcal', 'slack', 'notion'];

// 0 nombre · 1 para qué · 2 espacios (opcional) · 3 apps · 4 dónde nos conociste.
type Paso = 0 | 1 | 2 | 3 | 4;
const TOTAL = ULTIMO_PASO + 1;

// pasoDe() recorta el índice de Crear perfil a 0–4.
function pasoDe(n: number): Paso {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 4;
}

// textoDelBoton() elige Continuar / Crear / Conectar / Entrar a Orga según el paso.
function textoDelBoton(i: Paso, elegidos: number): string {
  switch (i) {
    case 0:
    case 1:
      return 'Continuar';
    case 2:
      return elegidos ? (elegidos === 1 ? 'Crear 1 espacio' : `Crear ${elegidos} espacios`) : 'Crear espacios';
    case 3:
      return 'Conectar';
    case 4:
      return 'Entrar a Orga';
    default: {
      const _n: never = i;
      return _n;
    }
  }
}

// cuerpoDelPaso() dibuja las preguntas (nombre/rubro, usos, espacios, apps, fuente).
function cuerpoDelPaso(
  i: Paso,
  name: string,
  rubro: string,
  uso: string[],
  apps: string[],
  fuente: string,
  elegidos: string[],
  ws: Workspace[],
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
            ¿Querés separar tus cosas
            <br />
            <span {...stylex.props(ui.h1Span)}>en espacios?</span>
          </h1>
          <p {...stylex.props(st.qlab)}>Podés crearlos ahora o después. Sin espacios, todo va junto en “Todo”.</p>
          <div {...stylex.props(ui.chiprow)}>
            {sugerenciasEspacios(uso).map((n) => {
              const ya = yaTiene(n, ws);
              const on = ya || elegidos.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  disabled={ya}
                  aria-pressed={on}
                  title={ya ? 'Ya lo tenés' : undefined}
                  {...stylex.props(ui.chip, on && ui.chipOn)}
                  onClick={() => pfEspacio(n)}
                >
                  {on ? '✓ ' : ''}
                  {n}
                </button>
              );
            })}
          </div>
        </>
      );
    case 3:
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
    case 4:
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

// CrearPerfil() son 5 preguntas (nombre y rubro, para qué, espacios —opcional—, qué apps, dónde nos conociste).
export default function CrearPerfil() {
  const i = pasoDe(useS((s) => s.pfI) || 0);
  const name = useS((s) => s.profile.name);
  const rubro = useS((s) => s.profile.rubro);
  const uso = useS((s) => s.profile.uso);
  const apps = useS((s) => s.profile.apps);
  const fuente = useS((s) => s.profile.fuente);
  const pfWs = useS((s) => s.pfWs);
  const ws = useS((s) => s.workspaces);
  // Los ya creados no cuentan para el botón.
  const elegidos = (pfWs ?? []).filter((n) => !yaTiene(n, ws));
  return (
    <div {...stylex.props(st.qwrap)}>
      <div {...stylex.props(st.qtop)}>
        <button type="button" {...stylex.props(ui.glass, ui.ib)} onClick={pfPrev} aria-label="Atrás">
          {ico(I.back, ui.ibIcon)}
        </button>
        <span {...stylex.props(ui.label)}>
          {i + 1} de {TOTAL}
        </span>
        <button type="button" {...stylex.props(st.skip)} onClick={pfDone}>
          Saltar
        </button>
      </div>
      <div {...stylex.props(st.qbar)}>
        <i {...stylex.props(st.qbarFill(((i + 1) * 100) / TOTAL))} />
      </div>
      <div {...stylex.props(st.qbody)}>{cuerpoDelPaso(i, name, rubro, uso, apps, fuente, elegidos, ws)}</div>
      <div {...stylex.props(st.qfoot)}>
        <button
          type="button"
          {...stylex.props(ui.wbtn, st.pfBtn)}
          disabled={i === 2 && !elegidos.length}
          onClick={i === ULTIMO_PASO ? pfDone : i === 2 ? pfEspaciosCrear : pfNext}
        >
          {textoDelBoton(i, elegidos.length)}
        </button>
        {i === 2 ? (
          <button type="button" {...stylex.props(ui.gbtn, ui.glass, st.ahoraNo)} onClick={pfEspaciosSaltar}>
            Ahora no
          </button>
        ) : null}
      </div>
    </div>
  );
}
