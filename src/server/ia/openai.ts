/* =========================================================
   ORGAAA · IA · MOTOR CON OPENAI (vía el AI SDK de Vercel)
   Para cambiar de proveedor: crear otro archivo que devuelva un MotorIA (por ejemplo con
   @ai-sdk/anthropic) y usarlo en correr.ts. La lógica no cambia.
   La clave sale de OPENAI_API_KEY (el SDK la lee sola); nunca se imprime.
   ========================================================= */
import { openai } from '@ai-sdk/openai';
import { generateText, Output, transcribe } from 'ai';
import { MODELOS, RAZONAMIENTO, TIEMPO_LLAMADA_MS, type Uso } from './config';
import { esquemaOrganizado, FallaIA, type MotorIA } from './motor';

// Las notas de voz de WhatsApp (Opus) pesan ~2 KB por segundo: sirve para estimar el costo
// cuando la API no devuelve la duración.
const BYTES_POR_SEGUNDO = 2000;

export function motorOpenAI(): MotorIA {
  return {
    async transcribir(audio, _tipo) {
      const r = await transcribe({
        model: openai.transcription(MODELOS.transcribir),
        audio,
        maxRetries: 1,
        abortSignal: AbortSignal.timeout(TIEMPO_LLAMADA_MS),
      });
      const segundos = r.durationInSeconds ?? Math.max(1, Math.round(audio.byteLength / BYTES_POR_SEGUNDO));
      return { texto: r.text.trim(), uso: { modelo: MODELOS.transcribir, segundos } };
    },

    async organizar({ sistema, mensaje, imagenes }) {
      const r = await generateText({
        model: openai(MODELOS.organizar),
        system: sistema,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: mensaje },
              ...imagenes.map((im) => ({ type: 'file' as const, mediaType: im.tipo, data: im.datos })),
            ],
          },
        ],
        output: Output.object({ schema: esquemaOrganizado }),
        providerOptions: { openai: { reasoningEffort: RAZONAMIENTO } },
        maxRetries: 1,
        abortSignal: AbortSignal.timeout(TIEMPO_LLAMADA_MS),
      });
      const cache = r.usage.inputTokenDetails?.cacheReadTokens ?? 0;
      const uso: Uso = {
        modelo: MODELOS.organizar,
        entrada: Math.max(0, (r.usage.inputTokens ?? 0) - cache),
        entradaCache: cache,
        salida: r.usage.outputTokens ?? 0,
      };
      if (!r.output) throw new FallaIA('La IA no devolvió el formato esperado.', uso);
      return { resultado: r.output, uso };
    },
  };
}
