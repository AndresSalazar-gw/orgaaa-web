'use client';
import { cloneElement, useEffect, useState, type FormEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import AppLogo from '@/components/AppLogo';
import WsIcon from '@/components/WsIcon';
import { I } from '@/lib/icons';
import { NW_CH, NW_COLORS, NW_KW, NW_PEOPLE, NW_TIME, NW_TYPES, SRC } from '@/lib/data';
import { go } from '@/lib/routes';
import { useS } from '@/state/store';
import type { SrcKey } from '@/state/types';
import { ui } from '@/styles/ui';
import { nwAdd, nwBack, nwCancel, nwCh, nwColor, nwDone, nwKw, nwNext, nwPp, nwSetName, nwTime, nwType } from './actions';
import { st } from './cuenta.styles';

// chips() fila de chips para elegir tipo, canal, persona o palabra.
function Chips({ arr, sel, onPick }: { arr: string[]; sel: string[]; onPick: (k: string) => void }) {
  return (
    <div {...stylex.props(ui.chiprow)}>
      {arr.map((x) => (
        <button type="button" key={x} {...stylex.props(ui.chip, sel.includes(x) && ui.chipOn)} onClick={() => onPick(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}

// AddInp() formulario para agregar una persona o una palabra a mano.
function AddInp({ id, ph }: { id: 'nwppin' | 'nwkwin'; ph: string }) {
  const [val, setVal] = useState('');
  // onAdd() manda el texto al workspace y deja el input listo para otra.
  function onAdd(e: FormEvent) {
    e.preventDefault();
    nwAdd(id, val);
    setVal('');
  }
  return (
    <form {...stylex.props(st.addrow)} onSubmit={onAdd}>
      <input
        {...stylex.props(ui.inp, ui.inpSm, ui.glass)}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        placeholder={ph}
        autoComplete="off"
      />
      <button type="submit" {...stylex.props(ui.ib, ui.glass)} aria-label="Agregar">
        {cloneElement(I.plus, stylex.props(ui.ibIcon))}
      </button>
    </form>
  );
}

// nwStepBody() el contenido de cada pregunta del cuestionario (0–5).
function NwStepBody({
  step,
  name,
  type,
  color,
  channels,
  people,
  keywords,
  time,
  sources,
}: {
  step: number;
  name: string;
  type: string;
  color: string;
  channels: string[];
  people: string[];
  keywords: string[];
  time: string[];
  sources: Record<string, boolean>;
}) {
  const chKeys = (Object.keys(NW_CH) as SrcKey[]).filter((k) => sources[k]);
  switch (step) {
    case 0:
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
            autoComplete="off"
          />
          <p {...stylex.props(st.qlab)}>¿Qué tipo es?</p>
          <Chips arr={NW_TYPES} sel={[type]} onPick={nwType} />
          <p {...stylex.props(st.qlab)}>Color</p>
          <div {...stylex.props(ui.chiprow)}>
            {NW_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                {...stylex.props(ui.dotc, color === c && ui.dotcOn, st.dotBg(c))}
                onClick={() => nwColor(c)}
                aria-label="Color"
              />
            ))}
          </div>
        </>
      );
    case 1:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.nwH1)}>
            ¿De dónde llegan
            <br />
            <span {...stylex.props(ui.h1Span)}>sus tareas?</span>
          </h1>
          <p {...stylex.props(ui.label, st.nwHint)}>Lo que venga de estos chats y canales va aquí.</p>
          {chKeys.map((k) => (
            <div key={k}>
              <p {...stylex.props(st.qlab)}>
                <AppLogo k={k} size="xs" /> {SRC[k].name}
              </p>
              <Chips arr={NW_CH[k]} sel={channels} onPick={nwCh} />
            </div>
          ))}
        </>
      );
    case 2:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.nwH1)}>
            ¿Quiénes
            <br />
            <span {...stylex.props(ui.h1Span)}>son parte?</span>
          </h1>
          <p {...stylex.props(ui.label, st.nwHint)}>Si alguien de aquí te pide algo, va a este workspace.</p>
          <div {...stylex.props(st.nwGap)} />
          <Chips arr={[...new Set(NW_PEOPLE.concat(people))]} sel={people} onPick={nwPp} />
          <AddInp id="nwppin" ph="Agregar persona" />
        </>
      );
    case 3: {
      const sug = [...new Set((NW_KW[type] || []).concat(keywords))];
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.nwH1)}>
            Palabras que
            <br />
            <span {...stylex.props(ui.h1Span)}>lo identifican.</span>
          </h1>
          <p {...stylex.props(ui.label, st.nwHint)}>Si un mensaje las menciona, va aquí.</p>
          <div {...stylex.props(st.nwGap)} />
          <Chips arr={sug} sel={keywords} onPick={nwKw} />
          <AddInp id="nwkwin" ph="Agregar palabra" />
        </>
      );
    }
    case 4:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.nwH1)}>
            ¿Cuándo le
            <br />
            <span {...stylex.props(ui.h1Span)}>dedicás tiempo?</span>
          </h1>
          <p {...stylex.props(ui.label, st.nwHint)}>Orga te sugiere sus tareas en esos momentos.</p>
          <div {...stylex.props(st.nwGap)} />
          <div {...stylex.props(st.circles)}>
            {NW_TIME.map((x) => (
              <button
                type="button"
                key={x}
                {...stylex.props(ui.glass, st.circ, time.includes(x) && st.circOn)}
                onClick={() => nwTime(x)}
              >
                {x}
              </button>
            ))}
          </div>
        </>
      );
    case 5:
      return (
        <>
          <h1 {...stylex.props(ui.h1, st.nwH1)}>
            Orga ya sabe
            <br />
            <span {...stylex.props(ui.h1Span)}>qué va aquí.</span>
          </h1>
          <div {...stylex.props(ui.glass, st.rules)}>
            <div {...stylex.props(st.rh)}>
              <WsIcon icon={(name || 'W').charAt(0).toUpperCase()} color={color} />
              <b {...stylex.props(st.rhB)}>{name || 'Nuevo workspace'}</b>
              <span {...stylex.props(ui.label)}>{type}</span>
            </div>
            {channels.length ? (
              <div {...stylex.props(st.rule)}>
                <span {...stylex.props(st.ruleSpan)}>Canales · peso 3</span>
                {channels.join(', ')}
              </div>
            ) : null}
            {people.length ? (
              <div {...stylex.props(st.rule)}>
                <span {...stylex.props(st.ruleSpan)}>Personas · peso 2</span>
                {people.join(', ')}
              </div>
            ) : null}
            {keywords.length ? (
              <div {...stylex.props(st.rule)}>
                <span {...stylex.props(st.ruleSpan)}>Palabras · peso 1</span>
                {keywords.join(', ')}
              </div>
            ) : null}
            {time.length ? (
              <div {...stylex.props(st.rule)}>
                <span {...stylex.props(st.ruleSpan)}>Te lo sugiere</span>
                {time.join(', ')}
              </div>
            ) : null}
          </div>
          <p {...stylex.props(ui.label, st.nwReady)}>
            Si Orga no está seguro, te pregunta. Cada vez que corregís, aprende.
          </p>
        </>
      );
    default:
      return null;
  }
}

// NuevoWorkspace() 5 preguntas para que Orga sepa qué tareas van ahí.
export default function NuevoWorkspace() {
  const nw = useS((s) => s.nw);
  const sources = useS((s) => s.sources);
  // Si no hay borrador, guard() ya manda a /cuenta; esto cubre el render intermedio.
  useEffect(() => {
    if (!nw) go('cuenta');
  }, [nw]);
  if (!nw) return null;
  const step = nw.step ?? 0;
  const bar = Math.min(100, (step + 1) * 20);

  return (
    <div {...stylex.props(st.nwwrap)}>
      <div {...stylex.props(st.qtop)}>
        <button type="button" {...stylex.props(ui.ib, ui.glass)} onClick={nwBack} aria-label="Atrás">
          {cloneElement(I.back, stylex.props(ui.ibIcon))}
        </button>
        <span {...stylex.props(ui.label)}>{step < 5 ? `${step + 1} de 5` : 'Listo'}</span>
        <button type="button" {...stylex.props(st.skip)} onClick={nwCancel}>
          Cancelar
        </button>
      </div>
      <div {...stylex.props(st.qbar)}>
        <i {...stylex.props(st.qbarI, st.qbarW(bar))} />
      </div>
      <div {...stylex.props(st.nwBody)}>
        <NwStepBody
          step={step}
          name={nw.name}
          type={nw.type}
          color={nw.color}
          channels={nw.channels}
          people={nw.people}
          keywords={nw.keywords}
          time={nw.time}
          sources={sources}
        />
      </div>
      <div {...stylex.props(st.qfoot)}>
        <button type="button" {...stylex.props(ui.wbtn, st.qContinue)} onClick={step < 5 ? nwNext : nwDone}>
          {step < 5 ? 'Continuar' : 'Crear workspace'}
        </button>
      </div>
    </div>
  );
}
