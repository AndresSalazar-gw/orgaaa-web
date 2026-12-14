'use client';
import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import WsIcon from '@/components/WsIcon';
import { userName } from '@/lib/core';
import { USOS } from '@/lib/data';
import { setBg } from '@/state/actions';
import { useS } from '@/state/store';
import type { Workspace } from '@/state/types';
import { colors } from '@/styles/tokens.stylex';
import { ui } from '@/styles/ui';
import { addWs, eliminarWs, renombrarWs } from './actions';
import { st } from './cuenta.styles';
import PaneBack from './pane-back';

// Fondos disponibles. El primero es el de por defecto (antes BGS en app.js).
const BGS: [string, string][] = [
  ['tinta', 'Tinta'],
  ['degradado', 'Degradado'],
];

// bgNow() fondo actual. Si el guardado ya no existe, usa 'tinta'.
function bgNow(bg: string | undefined): string {
  return BGS.some((b) => b[0] === bg) ? (bg as string) : 'tinta';
}

// PanePerfil() lo que Orga sabe de vos, fondo de la app y tus workspaces.
export default function PanePerfil() {
  const s = useS();
  const P = s.profile;
  const usos = P.uso.map((k) => (USOS.find((u) => u[0] === k) || [0, k])[1]).join(', ') || '—';

  return (
    <>
      <PaneBack />
      <h1 {...stylex.props(st.paneH1)}>
        Hola, {userName(s)}.<br />
        <span {...stylex.props(st.paneH1Span)}>Esto sabe Orga de vos.</span>
      </h1>
      <div {...stylex.props(st.pfgrid)}>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>Correo</div>
          <div {...stylex.props(st.pfV)}>{P.email || 'andrea.m@gmail.com'}</div>
        </div>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>A qué te dedicás</div>
          <div {...stylex.props(st.pfV)}>{P.rubro || '—'}</div>
        </div>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>Lo usás para</div>
          <div {...stylex.props(st.pfV)}>{usos}</div>
        </div>
        <div {...stylex.props(ui.glass, st.pfcard)}>
          <div {...stylex.props(st.pfK)}>Nos conociste por</div>
          <div {...stylex.props(st.pfV)}>{P.fuente || '—'}</div>
        </div>
      </div>
      <div {...stylex.props(st.sect)}>
        <span>Fondo de la app</span>
      </div>
      <div {...stylex.props(ui.chiprow, st.chiprowMt)}>
        {BGS.map(([k, l]) => (
          <button
            type="button"
            key={k}
            {...stylex.props(ui.chip, bgNow(s.bg) === k && ui.chipOn)}
            onClick={() => setBg(k)}
          >
            {l}
          </button>
        ))}
      </div>
      <div {...stylex.props(st.sect)}>
        <span>Tus workspaces</span>
        <button type="button" {...stylex.props(st.sectBtn)} onClick={addWs}>
          + Agregar
        </button>
      </div>
      {s.workspaces.map((w) => (
        <FilaWs key={w.id} w={w} pendientes={s.tasks.filter((t) => t.ws === w.id && !t.done).length} />
      ))}
    </>
  );
}

// FilaWs() un workspace con Renombrar (ahí mismo) y Eliminar (con confirmación: sus tareas no se borran).
function FilaWs({ w, pendientes }: { w: Workspace; pendientes: number }) {
  const [modo, setModo] = useState<'ver' | 'renombrar' | 'eliminar'>('ver');
  const [nombre, setNombre] = useState(w.name);
  const guardar = () => {
    if (renombrarWs(w.id, nombre)) setModo('ver');
  };

  if (modo === 'renombrar') {
    return (
      <form
        {...stylex.props(ui.glass, st.row)}
        onSubmit={(e) => {
          e.preventDefault();
          guardar();
        }}
      >
        <WsIcon icon={w.icon} color={w.color} />
        <input
          autoFocus
          aria-label={'Nuevo nombre para ' + w.name}
          value={nombre}
          maxLength={60}
          onChange={(e) => setNombre(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setNombre(w.name);
              setModo('ver');
            }
          }}
          {...stylex.props(st.rowT, fila.input)}
        />
        <button type="submit" {...stylex.props(ui.chip, ui.chipOn, fila.chip)}>
          Guardar
        </button>
        <button
          type="button"
          onClick={() => {
            setNombre(w.name);
            setModo('ver');
          }}
          {...stylex.props(ui.chip, fila.chip)}
        >
          Cancelar
        </button>
      </form>
    );
  }

  if (modo === 'eliminar') {
    return (
      <div {...stylex.props(ui.glass, st.row)} role="alertdialog" aria-label={'Eliminar ' + w.name}>
        <WsIcon icon={w.icon} color={w.color} />
        <span {...stylex.props(st.rowT, fila.pregunta)}>
          ¿Eliminar «{w.name}»?
          <br />
          <span {...stylex.props(ui.label)}>
            {pendientes
              ? `${pendientes === 1 ? 'Su tarea queda' : `Sus ${pendientes} tareas quedan`} sin workspace. No se borra nada.`
              : 'No tiene tareas pendientes.'}
          </span>
        </span>
        <button type="button" onClick={() => eliminarWs(w.id)} {...stylex.props(ui.chip, fila.chip, fila.peligro)}>
          Eliminar
        </button>
        <button type="button" onClick={() => setModo('ver')} {...stylex.props(ui.chip, fila.chip)}>
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <div {...stylex.props(ui.glass, st.row)}>
      <WsIcon icon={w.icon} color={w.color} />
      <span {...stylex.props(st.rowT)}>
        {w.name}
        <br />
        <span {...stylex.props(ui.label)}>{[...w.channels.slice(0, 2), ...w.people.slice(0, 2)].join(' · ')}</span>
      </span>
      <span {...stylex.props(st.rowM)}>{pendientes} pendientes</span>
      <button
        type="button"
        aria-label={'Renombrar ' + w.name}
        onClick={() => {
          setNombre(w.name);
          setModo('renombrar');
        }}
        {...stylex.props(st.sectBtn, fila.accion)}
      >
        Renombrar
      </button>
      <button type="button" aria-label={'Eliminar ' + w.name} onClick={() => setModo('eliminar')} {...stylex.props(st.sectBtn, fila.accion)}>
        Eliminar
      </button>
    </div>
  );
}

const fila = stylex.create({
  input: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    borderBottomWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.3)',
    color: 'inherit',
    fontFamily: 'inherit',
    paddingTop: '4px',
    paddingBottom: '4px',
    outlineStyle: 'none',
  },
  pregunta: {
    fontSize: '15px',
  },
  chip: {
    paddingTop: '6px',
    paddingBottom: '6px',
    paddingLeft: '12px',
    paddingRight: '12px',
    fontSize: '12.5px',
    whiteSpace: 'nowrap',
  },
  peligro: {
    color: colors.orange,
    borderColor: { default: 'rgba(239, 122, 53, 0.5)', ':hover': colors.orange },
  },
  accion: {
    whiteSpace: 'nowrap',
  },
});
