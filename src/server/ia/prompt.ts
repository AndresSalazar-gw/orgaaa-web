/* =========================================================
   ORGAAA · IA · LO QUE SE LE PIDE AL MODELO
   armarSistema() junta las instrucciones con el contexto de la persona, corto para que cueste poco:
   - sus workspaces (claves cortas w1, w2…: el modelo no copia UUIDs) con tipo, "¿De qué se trata?"
     y sus últimas tareas como ejemplos,
   - sus correcciones recientes (movió una tarea a otro workspace): así Orga aprende de ella,
   - sus tareas abiertas sin workspace (para entender "los prototipos" = cuáles),
   - un calendario de los próximos 14 días ya calculado (para "el viernes" no hay que hacer cuentas).
   Funciones puras: se prueban sin red.
   ========================================================= */
import { diaSemana, sumarDias } from '../tareas/fechas';

export type WsContexto = {
  id: string;
  name: string;
  type: string;
  description?: string | null;
  ejemplos?: string[]; // títulos de sus últimas tareas (hasta 5)
};
export type TareaContexto = { title: string; ws: string | null };
// de/a = id del workspace (null = sin workspace).
export type CorreccionContexto = { titulo: string; de: string | null; a: string | null };
export type ContextoIA = { tz: string; workspaces: WsContexto[]; tareas: TareaContexto[]; correcciones?: CorreccionContexto[] };

// Topes para que el prompt siga corto (y barato) aunque la persona tenga mucho.
export const MAX_EJEMPLOS_POR_WS = 5;
export const MAX_CORRECCIONES = 10;
const MAX_TAREAS_SUELTAS = 8;

const NOMBRES_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// clavesWs() = { w1: uuid, w2: uuid… } en el orden de los workspaces.
export function clavesWs(ws: WsContexto[]): Map<string, string> {
  return new Map(ws.map((w, i) => [`w${i + 1}`, w.id]));
}

// calendario() = "- hoy domingo 2026-12-13", "- mañana lunes 2026-12-14", "- martes 2026-12-15"…
export function calendario(hoy: string, dias = 14): string {
  const filas: string[] = [];
  for (let i = 0; i < dias; i++) {
    const f = sumarDias(hoy, i);
    const pre = i === 0 ? 'hoy ' : i === 1 ? 'mañana ' : '';
    filas.push(`- ${pre}${NOMBRES_DIA[diaSemana(f)]} ${f}`);
  }
  return filas.join('\n');
}

const corto = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

export function armarSistema(ctx: ContextoIA, hoy: string): string {
  const claves = clavesWs(ctx.workspaces);
  const deId = new Map([...claves].map(([k, id]) => [id, k]));
  const clave = (id: string | null) => (id ? (deId.get(id) ?? null) : 'ninguno');
  const ws = ctx.workspaces.length
    ? ctx.workspaces
        .map((w, i) => {
          const desc = w.description?.trim() ? ` — ${corto(w.description.trim(), 140)}` : '';
          const ej = (w.ejemplos ?? []).slice(0, MAX_EJEMPLOS_POR_WS).map((t) => `«${corto(t, 60)}»`);
          return `- w${i + 1}: ${corto(w.name, 40)} (${corto(w.type, 20)})${desc}${ej.length ? '\n  ejemplos: ' + ej.join('; ') : ''}`;
        })
        .join('\n')
    : '(no tiene workspaces: usá siempre workspace = null y nunca pongas "workspace" en falta)';
  // Solo las correcciones entre workspaces que siguen activos (o "ninguno").
  const correcciones = (ctx.correcciones ?? [])
    .filter((c) => clave(c.a) && clave(c.de) && c.titulo.trim())
    .slice(0, MAX_CORRECCIONES)
    .map((c) => `- «${corto(c.titulo, 60)}» → ${clave(c.a)} (Orga o la persona lo tenía en ${clave(c.de)})`);
  // Las tareas con workspace ya están como ejemplos: acá van las sueltas.
  const sueltas = ctx.tareas.filter((t) => !t.ws || !deId.has(t.ws)).slice(0, MAX_TAREAS_SUELTAS);
  const tareas = sueltas.length ? sueltas.map((t) => `- ${corto(t.title, 80)}`).join('\n') : '(ninguna)';

  return `Sos Orga, una app que convierte lo que a la persona le llega por WhatsApp en tareas claras.
La persona te reenvía mensajes, notas de voz o fotos (capturas de chat, pizarras, recibos, avances). Nunca le respondés: solo devolvés JSON.

Qué hacer:
- Sacá SOLO lo accionable para la persona. Un saludo, un sticker, un "ok", un meme o algo sin pedido → "tareas": [].
- Si hay varias cosas distintas para hacer, una tarea por cada una (máximo 5). No partas una misma cosa en pasos.
- "titulo": claro y específico, en español, empieza con verbo, máx. 80 caracteres. Usá el contexto: si dice "los prototipos" y hay una tarea abierta "Hacer prototipos de la app de turismo", el título dice de qué prototipos se trata.
- "primer_paso": una acción concreta que se pueda empezar en 2 minutos.
- "workspace": la clave (w1, w2…) del workspace que mejor encaja según su descripción, sus ejemplos y las correcciones de la persona (las correcciones mandan); null si no está claro.
- "fecha": AAAA-MM-DD solo si el mensaje menciona un día o plazo. Usá el calendario de abajo, no calcules. "antes del viernes" = el jueves anterior; "para el viernes" o "el viernes" = ese viernes; "antes del 20" = el 19. Sin mención → null. Nunca una fecha pasada.
- "hora": HH:MM en 24 h solo si se menciona una hora; si no, null.
- "fecha_texto": cómo lo dijo ("antes del 20", "el viernes a las 3"); null si no dijo nada.
- "prioridad": 1 urgente o con plazo de hoy/mañana, 2 normal, 3 puede esperar.
- "minutos": estimado realista (5 a 240).
- "confianza": 0 a 1, qué tan seguro estás de que es una tarea y de que la entendiste bien.
- "falta": lo importante que no quedó claro: "fecha" (si suena a que tiene plazo pero no se sabe cuál), "workspace" (si hay workspaces y no sabés cuál), "detalle" (si no se entiende qué hay que hacer). Vacío si está todo claro.
- "descripcion": si hay foto, una o dos frases con lo que se ve y lo accionable; si no hay foto, "".

Zona horaria: ${ctx.tz}. Calendario:
${calendario(hoy)}

Workspaces de la persona:
${ws}
${correcciones.length ? `\nCorrecciones recientes de la persona (aprendé de esto):\n${correcciones.join('\n')}\n` : ''}
Tareas abiertas sin workspace:
${tareas}`;
}

// armarMensaje() = lo que mandó la persona, con quién lo manda y las transcripciones.
export function armarMensaje(o: { de: string | null; texto: string; transcripciones: string[]; fotos: number }): string {
  const partes: string[] = [];
  if (o.de) partes.push(`Lo reenvía: ${corto(o.de, 60)}`);
  if (o.texto) partes.push(`Mensaje:\n${o.texto}`);
  o.transcripciones.forEach((t, i) => partes.push(`Nota de voz${o.transcripciones.length > 1 ? ' ' + (i + 1) : ''} (transcripción):\n${t}`));
  if (o.fotos) partes.push(o.fotos === 1 ? 'Adjuntó una foto (abajo).' : `Adjuntó ${o.fotos} fotos (abajo).`);
  return partes.join('\n\n') || '(mensaje vacío)';
}
