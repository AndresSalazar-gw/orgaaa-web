'use client';
import { cloneElement, useEffect } from 'react';
import * as stylex from '@stylexjs/stylex';
import WsIcon from '@/components/WsIcon';
import { I } from '@/lib/icons';
import { NW_COLORS, NW_TYPES } from '@/lib/data';
import { go } from '@/lib/routes';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { nwBack, nwCancel, nwColor, nwDescripcion, nwDone, nwNext, nwSetName, nwType } from './actions';
import { st } from './cuenta.styles';

// Chips() fila de chips para elegir el tipo.
function Chips({ arr, sel, onPick }: { arr: string[]; sel: string; onPick: (k: string) => void }) {
  return (
    <div {...stylex.props(ui.chiprow)}>
      {arr.map((x) => (
        <button
          type="button"
          key={x}
          aria-pressed={sel === x}
          {...stylex.props(ui.chip, sel === x && ui.chipOn)}
          onClick={() => onPick(x)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}

type Borrador = { name: string; type: string; color: string; description: string };

// Paso1() nombre, tipo, color y "¿De qué se trata?" (opcional).
function Paso1({ name, type, color, description }: Borrador) {
  return (
    <>
      <h1 {...stylex.props(ui.h1, st.nwH1)}>
        Nuevo workspace.
        <br />
        <span {...stylex.props(ui.h1Span)}>¿Cómo se llama?</span>
      </h1>
      <input
        {...stylex.props(ui.inp, ui.glass, st.nwName)}
        value={name}
        onChange={(e) => nwSetName(e.target.value)}
        placeholder="Ej: Proyecto ORGAAA"
        aria-label="Nombre del workspace"
        maxLength={60}
        autoComplete="off"
      />
      <p {...stylex.props(st.qlab)}>¿Qué tipo es?</p>
      <Chips arr={NW_TYPES} sel={type} onPick={nwType} />
      <p {...stylex.props(st.qlab)}>Color</p>
      <div {...stylex.props(ui.chiprow)}>
        {NW_COLORS.map((c) => (
          <button
            type="button"
            key={c}
            {...stylex.props(ui.dotc, color === c && ui.dotcOn, st.dotBg(c))}
            onClick={() => nwColor(c)}
            aria-label="Color"
            aria-pressed={color === c}
          />
        ))}
      </div>
      <p {...stylex.props(st.qlab)}>¿De qué se trata? (opcional)</p>
      <input
        {...stylex.props(ui.inp, ui.glass, st.nwName)}
        value={description}
        onChange={(e) => nwDescripcion(e.target.value)}
        placeholder="Ej: mi trabajo, artes y reels para clientes"
        aria-label="¿De qué se trata?"
        maxLength={140}
        autoComplete="off"
      />
    </>
  );
}

// Paso2() resumen: Orga ya sabe qué va acá (y aprende de cada corrección).
function Paso2({ name, type, color, description }: Borrador) {
  return (
    <>
      <h1 {...stylex.props(ui.h1, st.nwH1)}>
        Orga ya sabe
        <br />
        <span {...stylex.props(ui.h1Span)}>qué va aquí.</span>
      </h1>
      <div {...stylex.props(ui.glass, st.rules)}>
        <div {...stylex.props(st.rh)}>
          <WsIcon icon={(name || 'W').trim().charAt(0).toUpperCase()} color={color} />
          <b {...stylex.props(st.rhB)}>{name.trim() || 'Nuevo workspace'}</b>
          <span {...stylex.props(ui.label)}>{type}</span>
        </div>
        {description.trim() ? <p {...stylex.props(st.nwDesc)}>{description.trim()}</p> : null}
      </div>
      <p {...stylex.props(ui.label, st.nwReady)}>Si Orga no está seguro, te pregunta. Cada vez que corregís, aprende.</p>
    </>
  );
}

// NuevoWorkspace() 2 pasos: cómo se llama (y de qué se trata) → resumen.
export default function NuevoWorkspace() {
  const nw = useS((s) => s.nw);
  // Si no hay borrador, guard() ya manda a /cuenta; esto cubre el render intermedio.
  useEffect(() => {
    if (!nw) go('cuenta');
  }, [nw]);
  if (!nw) return null;
  // Un borrador viejo (del cuestionario de 5 preguntas) cae en el resumen.
  const paso = Math.min(1, Math.max(0, nw.step ?? 0));
  const b: Borrador = { name: nw.name, type: nw.type, color: nw.color, description: nw.description ?? '' };

  return (
    <div {...stylex.props(st.nwwrap)}>
      <div {...stylex.props(st.qtop)}>
        <button type="button" {...stylex.props(ui.ib, ui.glass)} onClick={nwBack} aria-label="Atrás">
          {cloneElement(I.back, stylex.props(ui.ibIcon))}
        </button>
        <span {...stylex.props(ui.label)}>{paso + 1} de 2</span>
        <button type="button" {...stylex.props(st.skip)} onClick={nwCancel}>
          Cancelar
        </button>
      </div>
      <div {...stylex.props(st.qbar)}>
        <i {...stylex.props(st.qbarI, st.qbarW((paso + 1) * 50))} />
      </div>
      <div {...stylex.props(st.nwBody)}>{paso === 0 ? <Paso1 {...b} /> : <Paso2 {...b} />}</div>
      <div {...stylex.props(st.qfoot)}>
        <button type="button" {...stylex.props(ui.wbtn, st.qContinue)} onClick={paso === 0 ? nwNext : nwDone}>
          {paso === 0 ? 'Continuar' : 'Crear workspace'}
        </button>
      </div>
    </div>
  );
}
