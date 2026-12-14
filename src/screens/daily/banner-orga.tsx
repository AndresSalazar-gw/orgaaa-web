'use client';
import * as stylex from '@stylexjs/stylex';
import { wsName } from '@/lib/core';
import { openTask } from '@/state/actions';
import { bannerDia, bannerListo, bannerWs, nombreDia, opcionesDia, tareaDelBanner } from '@/state/banner';
import { useS } from '@/state/store';
import { colors } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';
import { ui } from '@/styles/ui';

// Banner de Orga en Hoy: avisa qué tarea creó sola desde WhatsApp y deja corregirla en un toque.
// No bloquea nada: la tarea ya está en la lista (o en Semana, si es para otro día).
export default function BannerOrga() {
  const s = useS();
  const { t, total } = tareaDelBanner(s);
  if (!t) return null;

  const hayWs = s.workspaces.length > 0;
  const falta = t.falta ?? [];
  const faltaFecha = falta.includes('fecha');
  const faltaWs = hayWs && falta.includes('workspace');
  const faltaDetalle = !!t.revisar && !faltaFecha && !faltaWs;
  const dia = t.luego && t.plannedFor ? nombreDia(t.plannedFor) : null;
  const ws = t.ws ? wsName(t.ws, s) : null;

  // "Orga puso «X» en Trabajo" · "Orga anotó «X» para el viernes" · "Orga anotó «X»"
  const frase = (
    <>
      Orga {ws && !dia ? 'puso' : 'anotó'} <b {...stylex.props(est.titulo)}>«{t.title}»</b>
      {ws ? <> en {ws}</> : null}
      {dia ? <> para {dia === 'mañana' ? 'mañana' : 'el ' + dia}</> : null}
    </>
  );

  return (
    <div {...stylex.props(ui.glass, est.caja)} role="status" aria-live="polite">
      <div {...stylex.props(est.arriba)}>
        <span {...stylex.props(est.estrella)} aria-hidden="true">
          ✳
        </span>
        <p {...stylex.props(est.texto)}>
          {frase}
          {t.revisar ? <span {...stylex.props(est.revisar)}> · Por revisar</span> : null}
          {total > 1 ? <span {...stylex.props(est.mas)}> · {total - 1} más</span> : null}
        </p>
        <button type="button" onClick={() => bannerListo(t.id)} {...stylex.props(ui.chip, ui.chipOn, est.chip)}>
          Listo
        </button>
      </div>

      {/* Lo que falta primero: "¿Para cuándo?" */}
      {faltaFecha ? (
        <div {...stylex.props(est.fila)}>
          <span {...stylex.props(est.pregunta)}>¿Para cuándo?</span>
          {opcionesDia().map((o) => (
            <button key={o.label} type="button" onClick={() => bannerDia(t.id, o.fecha)} {...stylex.props(ui.chip, est.chip)}>
              {o.label}
            </button>
          ))}
        </div>
      ) : dia ? (
        // Quedó para otro día: [Hoy] la trae.
        <div {...stylex.props(est.fila)}>
          <button type="button" onClick={() => bannerDia(t.id, opcionesDia()[0].fecha)} {...stylex.props(ui.chip, est.chip)}>
            Hoy
          </button>
        </div>
      ) : null}

      {/* Workspaces como botones (si la persona tiene). */}
      {hayWs ? (
        <div {...stylex.props(est.fila)}>
          {faltaWs ? <span {...stylex.props(est.pregunta)}>¿Dónde va?</span> : null}
          {s.workspaces.map((w) => (
            <button
              key={w.id}
              type="button"
              aria-pressed={t.ws === w.id}
              onClick={() => bannerWs(t.id, t.ws === w.id ? null : w.id)}
              {...stylex.props(ui.chip, est.chip, t.ws === w.id && ui.chipOn)}
            >
              {w.name}
            </button>
          ))}
        </div>
      ) : null}

      {faltaDetalle ? (
        <div {...stylex.props(est.fila)}>
          <span {...stylex.props(est.pregunta)}>No estoy segura de haberlo entendido.</span>
          <button type="button" onClick={() => openTask(t.id)} {...stylex.props(ui.chip, est.chip)}>
            Revisar
          </button>
        </div>
      ) : null}
    </div>
  );
}

const est = stylex.create({
  caja: {
    display: 'grid',
    gap: 10,
    paddingTop: 14,
    paddingBottom: 14,
    paddingLeft: 16,
    paddingRight: 14,
    marginTop: 18,
    marginBottom: 4,
    borderRadius: 18,
  },
  arriba: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  estrella: {
    color: colors.orange,
    fontSize: 18,
    lineHeight: 1,
    flexShrink: 0,
  },
  texto: {
    flexGrow: 1,
    minWidth: 0,
    margin: 0,
    fontSize: { default: 14, [MQ.phone]: 13.5 },
    lineHeight: 1.35,
  },
  titulo: {
    fontWeight: 600,
  },
  revisar: {
    color: colors.orange,
    fontWeight: 600,
  },
  mas: {
    color: colors.mu,
  },
  fila: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 28,
  },
  pregunta: {
    fontSize: 12.5,
    color: colors.mu,
    marginRight: 4,
  },
  chip: {
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 12,
    paddingRight: 12,
    fontSize: 12.5,
  },
});
