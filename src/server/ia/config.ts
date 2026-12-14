/* =========================================================
   ORGAAA · IA · CONFIGURACIÓN (el ÚNICO lugar con nombres de modelo y precios)
   Para cambiar de modelo: cambiar MODELOS (y sumar su precio en PRECIOS).
   Precios en USD, de https://developers.openai.com/api/docs/pricing (revisados el 13 dic 2026).
   Variables de entorno (nunca se imprimen):
   - OPENAI_API_KEY:          clave de OpenAI. Sin ella la IA queda apagada.
   - ORGA_IA=off:             interruptor. Apaga la IA: los mensajes quedan con "→ tarea" manual.
   - ORGA_IA_LIMITE_DIARIO:   mensajes por usuario por día procesados con IA (por defecto 100).
   Sin dependencias de Next.js.
   ========================================================= */

export const MODELOS = {
  // Organiza mensajes en tareas (salida estructurada) y lee fotos (visión).
  organizar: 'gpt-6-luna',
  // Pasa notas de voz a texto.
  transcribir: 'gpt-transcribe',
} as const;

// Cuánto "piensa" el modelo antes de responder. "low" usa ~3 veces menos tokens que el default.
export const RAZONAMIENTO: 'none' | 'low' | 'medium' = 'low';

// USD por 1M de tokens (entrada, entrada en caché, salida) o por minuto de audio.
type Precio = { entrada?: number; entradaCache?: number; salida?: number; porMinuto?: number };
export const PRECIOS: Record<string, Precio> = {
  'gpt-6-luna': { entrada: 0.1, entradaCache: 0.01, salida: 0.5 },
  'gpt-5.6-luna': { entrada: 0.2, entradaCache: 0.02, salida: 1.2 },
  'gpt-transcribe': { porMinuto: 0.0045 },
};

// Límites para cuidar la plata y la estabilidad.
export const MAX_TAREAS_POR_MENSAJE = 5;
export const MAX_MEDIOS_POR_MENSAJE = 3;
export const MAX_BYTES_MEDIO = 10 * 1024 * 1024; // 10 MB por audio o foto
export const CONFIANZA_MINIMA = 0.6; // por debajo, la tarea queda "Por revisar"
export const TIEMPO_LLAMADA_MS = 25_000; // corte de cada llamada a OpenAI
export const MINUTOS_ATASCADO = 5; // un mensaje "leyendo" por más de esto se da por fallado

// iaActiva() = hay clave y no está apagada con ORGA_IA=off.
export function iaActiva(): boolean {
  return process.env.ORGA_IA?.trim().toLowerCase() !== 'off' && !!process.env.OPENAI_API_KEY;
}

// limiteDiario() = mensajes por usuario por día que pasan por la IA.
export function limiteDiario(): number {
  const n = Number(process.env.ORGA_IA_LIMITE_DIARIO);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 100;
}

export type Uso = {
  modelo: string;
  entrada?: number; // tokens de entrada (sin caché)
  entradaCache?: number;
  salida?: number; // tokens de salida (incluye los de razonamiento)
  segundos?: number; // duración del audio
};

// costoUsd() = costo aproximado de una llamada. 0 si el modelo no tiene precio cargado.
export function costoUsd(u: Uso): number {
  const p = PRECIOS[u.modelo];
  if (!p) return 0;
  const tokens =
    ((u.entrada ?? 0) * (p.entrada ?? 0) + (u.entradaCache ?? 0) * (p.entradaCache ?? p.entrada ?? 0) + (u.salida ?? 0) * (p.salida ?? 0)) /
    1_000_000;
  const audio = ((u.segundos ?? 0) / 60) * (p.porMinuto ?? 0);
  return Math.round((tokens + audio) * 1e6) / 1e6;
}
