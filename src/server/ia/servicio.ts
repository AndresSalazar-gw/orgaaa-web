/* =========================================================
   ORGAAA · IA · PROCESAR UN MENSAJE DE WHATSAPP (sin Next, sin Drizzle, sin OpenAI)
   procesarConIA() corre en segundo plano, después de que el webhook ya respondió <Response/>:
   1) "Reserva" el mensaje (pending → processing): si Twilio lo reenvía, no se procesa dos veces.
   2) Revisa el interruptor y el límite diario de la persona.
   3) Audio → descarga y transcribe. Foto → descarga y va junto al pedido (visión). Texto → tal cual.
   4) Le pide a la IA las tareas (salida estructurada) con el contexto de la persona.
   5) Crea las tareas (+ su evento "created" en task_events) y liga el mensaje, todo en una transacción.
   Si algo falla, el mensaje queda con su estado (failed, limited, off) y en "Te escribieron" sigue
   el "→ tarea" manual de siempre: nada se pierde. WhatsApp es SOLO ENTRADA: nunca se responde.
   ========================================================= */
import type { NewAiUsage, NewTask, NewTaskEvent } from '../db/schema';
import { uuidDe } from '../ids';
import { diasEntre, esEtiquetaRelativa, esFecha, hoyEn, instanteEn, zonaValida } from '../tareas/fechas';
import { DescargaError, esAudio, esFoto, esSticker, mediosDe, type Descargar } from '../whatsapp/adjuntos';
import { resumen } from '../whatsapp/servicio';
import { CONFIANZA_MINIMA, costoUsd, MAX_MEDIOS_POR_MENSAJE, MAX_TAREAS_POR_MENSAJE, MINUTOS_ATASCADO, type Uso } from './config';
import { FallaIA, type Imagen, type MotorIA, type Organizado, type TareaIA } from './motor';
import { armarMensaje, armarSistema, clavesWs, type ContextoIA } from './prompt';

export type EstadoIA = 'pending' | 'processing' | 'done' | 'no_action' | 'failed' | 'limited' | 'off';

// El mensaje tal como lo necesita la IA.
export type EntranteIA = {
  id: string;
  userId: string;
  body: string;
  fromName: string | null;
  raw: Record<string, string>;
};

export type CierreEntrante = { aiStatus: EstadoIA; aiError?: string | null; transcript?: string | null; gist?: string };

export interface IaRepo {
  // Pasa el mensaje a "processing" si estaba pendiente (o trabado hace rato). null si otro ya lo tomó.
  reclamar(id: string, ahora: Date, trabadoAntesDe: Date): Promise<EntranteIA | null>;
  contexto(userId: string): Promise<ContextoIA>;
  // Cuántos mensajes de la persona pasaron por la IA en su día de hoy.
  procesadosHoy(userId: string, tz: string, hoy: string): Promise<number>;
  registrarUso(fila: NewAiUsage): Promise<void>;
  // true si el mensaje ya tiene tarea (alguien tocó "→ tarea" mientras la IA leía).
  yaTieneTarea(id: string): Promise<boolean>;
  cerrar(id: string, c: CierreEntrante, ahora: Date): Promise<void>;
  // Crea las tareas + eventos y cierra el mensaje como "done", en UNA transacción.
  guardarTareas(id: string, userId: string, tareas: NewTask[], eventos: NewTaskEvent[], c: CierreEntrante, ahora: Date): Promise<void>;
}

export type Deps = {
  repo: IaRepo;
  motor: MotorIA | null; // null = IA apagada (ORGA_IA=off o sin clave)
  descargar: Descargar;
  limiteDiario: number;
};

export type ResultadoIA = EstadoIA | 'ya_tomado';

/* ---------- ayudas puras ---------- */
const limpio = (x: string | null | undefined, max: number) => (x ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const entre = (x: number, min: number, max: number, def: number) => (Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : def);

// tareasDesdeIA() convierte lo que devolvió la IA en filas de tasks y task_events, corrigiendo todo
// lo que pueda venir mal (fechas pasadas, workspaces inventados, números fuera de rango).
export function tareasDesdeIA(
  o: { entrante: EntranteIA; organizado: Organizado; ctx: ContextoIA; ahora: Date; modelo: string },
): { tareas: NewTask[]; eventos: NewTaskEvent[] } {
  const { entrante: m, organizado, ctx, ahora, modelo } = o;
  const tz = zonaValida(ctx.tz);
  const hoy = hoyEn(tz, ahora);
  const claves = clavesWs(ctx.workspaces);
  const hayWs = ctx.workspaces.length > 0;
  const tareas: NewTask[] = [];
  const eventos: NewTaskEvent[] = [];

  organizado.tareas
    .filter((t) => limpio(t.titulo, 120))
    .slice(0, MAX_TAREAS_POR_MENSAJE)
    .forEach((t: TareaIA, i) => {
      // Fecha: solo hoy o futura (hasta un año). Si se menciona, el día planeado es ese.
      const fecha = t.fecha && esFecha(t.fecha) && diasEntre(hoy, t.fecha) >= 0 && diasEntre(hoy, t.fecha) <= 366 ? t.fecha : null;
      const hora = t.hora && /^([01]\d|2[0-3]):[0-5]\d$/.test(t.hora) ? t.hora : null;
      const dueAt = fecha ? instanteEn(fecha, hora ?? '23:59', tz) : hora ? instanteEn(hoy, hora, tz) : null;
      const dicho = limpio(t.fecha_texto, 60);
      const ws = t.workspace ? (claves.get(t.workspace.trim().toLowerCase()) ?? null) : null;
      const confianza = entre(t.confianza, 0, 1, 0.5);
      const falta = [...new Set(t.falta)].filter((f) => f !== 'workspace' || hayWs);
      const revisar = confianza < CONFIANZA_MINIMA || falta.length > 0;
      const id = uuidDe(`${m.id}:ia:${i}`);
      tareas.push({
        id,
        userId: m.userId,
        workspaceId: ws,
        title: limpio(t.titulo, 120),
        firstStep: limpio(t.primer_paso, 300) || null,
        source: 'wa',
        sourceFrom: limpio(m.fromName, 120) || null,
        sourceChat: 'WhatsApp',
        dueAt,
        dueNote: dicho && !esEtiquetaRelativa(dicho) && (fecha || hora) ? dicho : null,
        plannedFor: fecha ?? hoy,
        priority: Math.round(entre(t.prioridad, 1, 3, 2)),
        sortOrder: 50 + i * 0.01,
        estimateMin: Math.round(entre(t.minutos, 5, 240, 15)),
        status: 'open',
        inboundMessageId: m.id,
        aiCreated: true,
        aiConfidence: Math.round(confianza * 100) / 100,
        needsReview: revisar,
        reviewMissing: falta,
        createdAt: ahora,
        updatedAt: ahora,
      });
      eventos.push({
        id: uuidDe(`${m.id}:ia:${i}:created`),
        userId: m.userId,
        taskId: id,
        type: 'created',
        at: ahora,
        timezone: tz,
        meta: { origen: 'whatsapp', por: 'ia', inboundId: m.id, modelo, confianza, revisar, falta },
      });
    });
  return { tareas, eventos };
}

/* ---------- procesar ---------- */
export async function procesarConIA(d: Deps, inboundId: string, ahora: Date): Promise<ResultadoIA> {
  const { repo } = d;
  const m = await repo.reclamar(inboundId, ahora, new Date(ahora.getTime() - MINUTOS_ATASCADO * 60_000));
  if (!m) return 'ya_tomado';

  const cerrar = async (aiStatus: EstadoIA, extra: Omit<CierreEntrante, 'aiStatus'> = {}) => {
    await repo.cerrar(m.id, { aiStatus, ...extra }, ahora);
    return aiStatus;
  };

  // Registra lo que costó cada llamada (también las que fallaron, si consumieron algo).
  const anotar = async (kind: 'transcribir' | 'organizar', uso: Uso, ok: boolean) => {
    try {
      await repo.registrarUso({
        userId: m.userId,
        inboundMessageId: m.id,
        kind,
        model: uso.modelo,
        inputTokens: uso.entrada ?? null,
        cachedInputTokens: uso.entradaCache ?? null,
        outputTokens: uso.salida ?? null,
        audioSeconds: uso.segundos ?? null,
        costUsd: costoUsd(uso).toFixed(6),
        ok,
        createdAt: ahora,
      });
    } catch {
      // Si no se pudo anotar el costo, no se frena la tarea.
    }
  };

  if (!d.motor) return cerrar('off');

  const transcripciones: string[] = [];
  try {
    const ctx = await repo.contexto(m.userId);
    const tz = zonaValida(ctx.tz);
    const hoy = hoyEn(tz, ahora);
    if ((await repo.procesadosHoy(m.userId, tz, hoy)) >= d.limiteDiario) return cerrar('limited', { aiError: 'limite_diario' });

    // Adjuntos: audios y fotos (hasta 3). Stickers y otros archivos (PDF, video) no van a la IA.
    const medios = mediosDe(m.raw).slice(0, MAX_MEDIOS_POR_MENSAJE);
    const audios = medios.filter((x) => esAudio(x.tipo));
    const fotos = medios.filter((x) => esFoto(x.tipo));
    const otros = medios.filter((x) => !esAudio(x.tipo) && !esFoto(x.tipo) && !esSticker(x.tipo));
    const texto = m.body.trim();

    if (!texto && !audios.length && !fotos.length) {
      // Solo un sticker: nada accionable. Solo un PDF o video: no lo sabemos leer → "→ tarea" a mano.
      return otros.length ? cerrar('failed', { aiError: 'tipo_no_soportado' }) : cerrar('no_action');
    }

    for (const a of audios) {
      const datos = await d.descargar(a, m.raw);
      try {
        const r = await d.motor.transcribir(datos, a.tipo);
        await anotar('transcribir', r.uso, true);
        if (r.texto) transcripciones.push(r.texto);
      } catch (e) {
        if (e instanceof FallaIA && e.uso) await anotar('transcribir', e.uso, false);
        throw e;
      }
    }
    const imagenes: Imagen[] = [];
    for (const f of fotos) imagenes.push({ datos: await d.descargar(f, m.raw), tipo: f.tipo });

    if (!texto && !transcripciones.length && !imagenes.length) return cerrar('no_action', { transcript: null });

    let organizado: Organizado;
    let modelo: string;
    try {
      const r = await d.motor.organizar({
        sistema: armarSistema(ctx, hoy),
        mensaje: armarMensaje({ de: m.fromName, texto, transcripciones, fotos: imagenes.length }),
        imagenes,
      });
      await anotar('organizar', r.uso, true);
      organizado = r.resultado;
      modelo = r.uso.modelo;
    } catch (e) {
      if (e instanceof FallaIA && e.uso) await anotar('organizar', e.uso, false);
      throw e;
    }

    // Lo que entendió Orga: la transcripción y/o la descripción de la foto.
    const descripcion = limpio(organizado.descripcion, 1000);
    const transcript = [...transcripciones, descripcion].filter(Boolean).join('\n\n') || null;
    const gist = resumen([texto, ...transcripciones, imagenes.length ? descripcion : ''].filter(Boolean).join(' · '), 0);

    const { tareas, eventos } = tareasDesdeIA({ entrante: m, organizado, ctx, ahora, modelo });
    if (!tareas.length) return cerrar('no_action', { transcript, gist });
    // Si mientras leía alguien lo pasó a tarea a mano, no se duplica.
    if (await repo.yaTieneTarea(m.id)) return cerrar('done', { transcript, gist });
    await repo.guardarTareas(m.id, m.userId, tareas, eventos, { aiStatus: 'done', transcript, gist }, ahora);
    return 'done';
  } catch (e) {
    // Motivo corto, sin datos del mensaje.
    const motivo = e instanceof DescargaError ? `descarga:${e.codigo}` : e instanceof FallaIA ? 'formato' : 'ia';
    const transcript = transcripciones.join('\n\n') || null;
    return cerrar('failed', { aiError: motivo, ...(transcript ? { transcript, gist: resumen(transcript, 0) } : {}) });
  }
}
