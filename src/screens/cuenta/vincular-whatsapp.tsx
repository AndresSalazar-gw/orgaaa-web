'use client';
/* =========================================================
   ORGAAA · VINCULAR WHATSAPP (modo real, con sesión)
   1) Pide un código ORGA-XXXX al servidor (vence en 15 min).
   2) La persona lo manda al número de Orga (link wa.me con el código ya escrito).
   3) Mientras tanto se consulta el estado cada 3 s; al vincularse muestra "Vinculado ✓ ···1234".
   Orga NUNCA contesta por WhatsApp: lo que mandes aparece en "Te escribieron".
   ========================================================= */
import { useCallback, useEffect, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import AppLogo from '@/components/AppLogo';
import { cargarEstadoWa, pedirCodigoWa, type CodigoWa } from '@/lib/whatsapp';
import { closeAll, useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import { st } from './cuenta.styles';

type Fase = 'pidiendo' | 'esperando' | 'vinculado' | 'vencido' | 'error';

// numeroLindo() muestra +17372212163 como "+1 737 221 2163".
function numeroLindo(n: string): string {
  const d = n.replace(/\D/g, '');
  return d.length === 11 && d.startsWith('1') ? `+1 ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : n;
}

// minutosQueQuedan() "Vence en 14 min" a partir de la fecha de vencimiento.
function minutosQueQuedan(venceEn: string): number {
  return Math.max(0, Math.ceil((new Date(venceEn).getTime() - Date.now()) / 60_000));
}

export default function VincularWhatsapp() {
  const wa = useUI((u) => u.wa);
  const [fase, setFase] = useState<Fase>(wa.vinculado ? 'vinculado' : 'pidiendo');
  const [datos, setDatos] = useState<CodigoWa | null>(null);
  const [error, setError] = useState('');
  const [, setTic] = useState(0); // para refrescar el "vence en"

  // nuevoCodigo() pide un código y pasa a esperar el mensaje.
  const nuevoCodigo = useCallback(async () => {
    setFase('pidiendo');
    setError('');
    try {
      setDatos(await pedirCodigoWa());
      setFase('esperando');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo generar el código.');
      setFase('error');
    }
  }, []);

  // Al abrir: si no está vinculado, pide el código enseguida.
  useEffect(() => {
    if (!wa.vinculado) void nuevoCodigo();
    // solo al abrir la ventana
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mientras espera: consulta el estado cada 3 s y avisa cuando vence el código.
  useEffect(() => {
    if (fase !== 'esperando' || !datos) return;
    const t = setInterval(async () => {
      setTic((n) => n + 1);
      if (Date.now() >= new Date(datos.venceEn).getTime()) {
        setFase('vencido');
        return;
      }
      const e = await cargarEstadoWa();
      // Vinculado y sin código pendiente = el código que mostramos ya se usó.
      if (e?.vinculado && !e.pendiente) setFase('vinculado');
    }, 3000);
    return () => clearInterval(t);
  }, [fase, datos]);

  return (
    <div>
      <div {...stylex.props(st.oauthApps)}>
        <AppLogo k="wa" size="lg" />
        <span {...stylex.props(st.dash)} />
        <AppLogo k="voz" size="lg" />
      </div>
      <h3 {...stylex.props(st.oauthH3)}>Vinculá tu WhatsApp</h3>
      <p {...stylex.props(st.who)}>
        Orga solo lee lo que le mandés. Nunca te contesta por WhatsApp: lo ves acá, en “Te escribieron”.
      </p>

      {fase === 'vinculado' ? (
        <>
          <p {...stylex.props(st.waOk)}>Vinculado ✓ ···{wa.ultimos4}</p>
          <div {...stylex.props(st.acts)}>
            <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={() => void nuevoCodigo()}>
              Vincular otro número
            </button>
            <button type="button" {...stylex.props(ui.wbtn)} onClick={closeAll}>
              Listo
            </button>
          </div>
        </>
      ) : null}

      {fase === 'pidiendo' ? (
        <p {...stylex.props(st.waEstado)}>
          Generando tu código
          <span {...stylex.props(ui.dots)} />
        </p>
      ) : null}

      {fase === 'esperando' && datos ? (
        <>
          {/* El paso principal (y único destacado): mandar el código. */}
          <div {...stylex.props(st.waPaso)}>
            <span {...stylex.props(st.waPasoN)}>Mandale este código a Orga</span>
            <span {...stylex.props(st.waCodigo)}>{datos.codigo}</span>
            <span {...stylex.props(ui.label)}>al {numeroLindo(datos.numero)}</span>
            <a href={datos.enlace} target="_blank" rel="noreferrer" {...stylex.props(ui.wbtn, st.waEnlace)}>
              Mandar código por WhatsApp
            </a>
          </div>
          {/* Sandbox de Twilio: el "join" es solo una nota secundaria (casi siempre ya estás unido).
              Si no está TWILIO_SANDBOX_JOIN (por ejemplo con Meta), el servidor manda union: null y no aparece. */}
          {datos.union ? (
            <p {...stylex.props(st.waNota)}>
              ¿Primera vez o el código no llega? Mandá primero{' '}
              <a href={datos.union.enlace} target="_blank" rel="noreferrer" {...stylex.props(st.waNotaLink)}>
                «{datos.union.texto}»
              </a>{' '}
              al mismo número.
            </p>
          ) : null}
          <p {...stylex.props(st.waEstado)} role="status">
            Esperando tu mensaje
            <span {...stylex.props(ui.dots)} />· vence en {minutosQueQuedan(datos.venceEn)} min
          </p>
          <button type="button" {...stylex.props(ui.gbtn, ui.glass, ui.wbtnFull)} onClick={closeAll}>
            Cerrar
          </button>
        </>
      ) : null}

      {fase === 'vencido' ? (
        <>
          <p {...stylex.props(st.waError)}>El código venció. Generá uno nuevo y mandalo de nuevo.</p>
          <div {...stylex.props(st.acts)}>
            <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={closeAll}>
              Cerrar
            </button>
            <button type="button" {...stylex.props(ui.wbtn)} onClick={() => void nuevoCodigo()}>
              Generar otro
            </button>
          </div>
        </>
      ) : null}

      {fase === 'error' ? (
        <>
          <p {...stylex.props(st.waError)}>{error}</p>
          <div {...stylex.props(st.acts)}>
            <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={closeAll}>
              Cerrar
            </button>
            <button type="button" {...stylex.props(ui.wbtn)} onClick={() => void nuevoCodigo()}>
              Probar otra vez
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
