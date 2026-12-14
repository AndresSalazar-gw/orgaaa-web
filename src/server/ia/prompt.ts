/* =========================================================
   ORGAAA · IA · LO QUE SE LE PIDE AL MODELO
   armarPedido() junta las instrucciones con el contexto de la persona:
   - sus workspaces (con claves cortas w1, w2…: el modelo no tiene que copiar UUIDs),
   - sus tareas abiertas recientes (para entender "los prototipos" = cuáles),
   - un calendario de los próximos 14 días ya calculado (para "el viernes" no hay que hacer cuentas).
   Funciones puras: se prueban sin red.
   ========================================================= */
import { diaSemana, sumarDias } from '../tareas/fechas';

export type WsContexto = { id: string; name: string; type: string; keywords: string[]; people: string[]; channels: string[] };
export type TareaContexto = { title: string; ws: string | null };
export type ContextoIA = { tz: string; workspaces: WsContexto[]; tareas: TareaContexto[] };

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
  const ws = ctx.workspaces.length
    ? ctx.workspaces
        .map((w, i) => {
          const pistas = [...w.keywords, ...w.people, ...w.channels].slice(0, 12).map((x) => corto(x, 30));
          return `- w${i + 1}: ${corto(w.name, 40)} (${corto(w.type, 20)})${pistas.length ? ' · pistas: ' + pistas.join(', ') : ''}`;
        })
        .join('\n')
    : '(no tiene workspaces: usá siempre workspace = null y nunca pongas "workspace" en falta)';
  const tareas = ctx.tareas.length
    ? ctx.tareas.map((t) => `- ${corto(t.title, 90)}${t.ws && deId.has(t.ws) ? ` [${deId.get(t.ws)}]` : ''}`).join('\n')
    : '(ninguna)';

  return `Sos Orga, una app que convierte lo que a la persona le llega por WhatsApp en tareas claras.
La persona te reenvía mensajes, notas de voz o fotos (capturas de chat, pizarras, recibos, avances). Nunca le respondés: solo devolvés JSON.

Qué hacer:
- Sacá SOLO lo accionable para la persona. Un saludo, un sticker, un "ok", un meme o algo sin pedido → "tareas": [].
- Si hay varias cosas distintas para hacer, una tarea por cada una (máximo 5). No partas una misma cosa en pasos.
- "titulo": claro y específico, en español, empieza con verbo, máx. 80 caracteres. Usá el contexto: si dice "los prototipos" y hay una tarea abierta "Hacer prototipos de la app de turismo", el título dice de qué prototipos se trata.
- "primer_paso": una acción concreta que se pueda empezar en 2 minutos.
- "workspace": la clave (w1, w2…) del workspace que mejor encaja por tema, persona o pistas; null si no está claro.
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

Tareas abiertas recientes:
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
