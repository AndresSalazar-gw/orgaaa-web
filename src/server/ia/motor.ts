/* =========================================================
   ORGAAA · IA · INTERFAZ DEL MOTOR
   La lógica (servicio.ts) no sabe qué proveedor de IA hay atrás: usa solo MotorIA.
   Hoy: OpenAI con el AI SDK de Vercel (openai.ts). Los tests usan un motor simulado.
   El esquema de la respuesta (lo que devuelve "organizar") está acá, con zod.
   ========================================================= */
import { z } from 'zod';
import type { Uso } from './config';

export type Imagen = { datos: Uint8Array; tipo: string };

export type PedidoOrganizar = {
  sistema: string; // instrucciones + contexto (workspaces, tareas, calendario)
  mensaje: string; // lo que mandó la persona (texto y/o transcripción)
  imagenes: Imagen[];
};

// Lo que devuelve la IA. Todos los campos son obligatorios (salida estructurada estricta): lo que
// no aplica viene null. Los rangos se corrigen después en el servidor.
export const esquemaOrganizado = z.object({
  // Foto: qué se ve, en una o dos frases (lo accionable). Texto o audio: "".
  descripcion: z.string(),
  tareas: z.array(
    z.object({
      titulo: z.string(), // claro y específico, empieza con verbo
      primer_paso: z.string(), // algo concreto para arrancar en 2 minutos
      workspace: z.string().nullable(), // clave del workspace (w1, w2…) o null
      fecha: z.string().nullable(), // AAAA-MM-DD si se menciona un día
      hora: z.string().nullable(), // HH:MM (24 h) si se menciona una hora
      fecha_texto: z.string().nullable(), // cómo lo dijo ("antes del 20", "el viernes")
      prioridad: z.number(), // 1 alta · 2 normal · 3 baja
      minutos: z.number(), // estimado
      confianza: z.number(), // 0 a 1
      falta: z.array(z.enum(['fecha', 'workspace', 'detalle'])), // lo importante que no quedó claro
    }),
  ),
});
export type Organizado = z.infer<typeof esquemaOrganizado>;
export type TareaIA = Organizado['tareas'][number];

export interface MotorIA {
  transcribir(audio: Uint8Array, tipo: string): Promise<{ texto: string; uso: Uso }>;
  organizar(p: PedidoOrganizar): Promise<{ resultado: Organizado; uso: Uso }>;
}

// Error de una llamada a la IA que igual consumió algo (para registrarlo).
export class FallaIA extends Error {
  constructor(
    mensaje: string,
    public uso: Uso | null = null,
  ) {
    super(mensaje);
    this.name = 'FallaIA';
  }
}
