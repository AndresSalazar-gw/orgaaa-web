/* =========================================================
   ORGAAA · CEREBRO DE ORGA EN EL SERVIDOR (Route Handler)
   El chat "Hey Orga" le manda aquí la conversación y tus datos.
   Esta función le pregunta a Claude (API de Anthropic) y devuelve:
   { reply: "lo que Orga dice", actions: [ ...lo que Orga quiere hacer ] }
   La clave de la API vive SOLO aquí (ANTHROPIC_API_KEY),
   nunca en el navegador ni en GitHub.
   Se llama desde el navegador en: /api/orga
   Solo responde con sesión de Clerk. Sin sesión devuelve 401 y la app sigue con sus
   respuestas por palabras clave (el modo demo de siempre). Para un sitio de demostración
   se puede abrir a visitantes sin sesión con ORGA_DEMO_ABIERTO=1 (con un límite más bajo).
   ========================================================= */
import { auth } from '@clerk/nextjs/server';
import { tieneAcceso } from '@/server/sesion';

export const runtime = 'nodejs';

// Dirección de la API de mensajes de Anthropic.
const API_URL = 'https://api.anthropic.com/v1/messages';
// Modelo rápido y barato, ideal para un chat corto.
const MODEL = 'claude-haiku-5-5';
// Tope de tokens de la respuesta (las respuestas de Orga son cortas).
const MAX_TOKENS = 600;
// Largo máximo permitido para cada mensaje del chat.
const MAX_CHARS = 2000;
// Cuántos mensajes del historial le mandamos a Claude.
const MAX_HISTORIAL = 12;
// Límite simple: 30 pedidos por minuto por usuario con sesión…
const LIMITE_POR_MINUTO = 30;
// …y 10 por minuto por IP para visitantes sin sesión (solo si ORGA_DEMO_ABIERTO=1).
const LIMITE_DEMO_POR_MINUTO = 10;
// Si Claude tarda más de esto, cortamos y devolvemos un error claro.
const TIEMPO_MAXIMO_MS = 9000;

type JsonMap = Record<string, unknown>;
type MensajeChat = { role: 'user' | 'assistant'; content: string };
type TareaCtx = {
  id: string;
  titulo: string;
  workspace: string | null;
  minutos: number | null;
  prioridad: number | null;
  fecha: string | null;
  hecha: boolean;
};
type WorkspaceCtx = { id: string; nombre: string };
type ToolUse = { id: string; name: string; input?: JsonMap };
type ClaudeBlock = { type: string; text?: string; id?: string; name?: string; input?: JsonMap };
type ClaudeData = { content?: ClaudeBlock[]; stop_reason?: string };
type ToolSchema = {
  name: string;
  description: string;
  strict: boolean;
  input_schema: {
    type: 'object';
    properties: JsonMap;
    required: string[];
    additionalProperties: boolean;
  };
};

/* ---------- límite de pedidos (por usuario o por IP) ---------- */
// Guardamos en memoria las horas de los últimos pedidos de cada usuario ("u:…") o IP ("ip:…").
const pedidosPorIp = new Map<string, number[]>();

// ipDe() saca la IP del visitante (proxy de Vercel/Netlify o desconocida).
function ipDe(req: Request) {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const primera = fwd.split(',')[0]?.trim();
    if (primera) return primera;
  }
  return req.headers.get('x-nf-client-connection-ip') || 'desconocida';
}

// demasiadosPedidos() devuelve true si esa clave (usuario o IP) ya llegó a su límite en el último minuto.
function demasiadosPedidos(ip: string, limite = LIMITE_POR_MINUTO) {
  const ahora = Date.now();
  const recientes = (pedidosPorIp.get(ip) || []).filter((t) => ahora - t < 60_000);
  if (recientes.length >= limite) {
    pedidosPorIp.set(ip, recientes);
    return true;
  }
  recientes.push(ahora);
  pedidosPorIp.set(ip, recientes);
  if (pedidosPorIp.size > 5000) {
    for (const [k, v] of pedidosPorIp) if (!v.some((t) => ahora - t < 60_000)) pedidosPorIp.delete(k);
  }
  return false;
}

/* ---------- personalidad de Orga (system prompt) ---------- */
const SYSTEM = `Sos Orga, el asistente de organización de ORGAAA, para estudiantes universitarios que estudian y trabajan.

Cómo hablás:
- Siempre respondés con 1 a 3 frases cálidas en español salvadoreño con voseo ("tenés", "empezá", "contame"). Directo, como una amiga que sabe organizarse.
- Tus respuestas a veces se leen en voz alta: sin listas, sin viñetas, sin emojis, sin markdown.
- Nunca hacés sentir culpa por lo atrasado. Si algo se pasó, lo reacomodás y seguís ("lo demás espera").
- Los mensajes del usuario a veces vienen de una transcripción de voz y pueden traer palabras mal oídas. Si no entendés qué quiso decir, preguntale en una frase corta en vez de adivinar, y no uses herramientas hasta que te aclare.

Qué decir después de cada acción (los resultados de las herramientas te dicen lo que la app hizo):
- Si priorizaste: nombrá en orden las 3 primeras tareas y da una razón corta para la primera (su fecha límite, los minutos que toma o la carga del día).
- Si agregaste una tarea: confirmá a qué workspace fue, por su nombre.
- Si completaste una tarea: celebralo corto y decí qué sigue, si hay algo.
- Si guardaste un recordatorio: confirmá qué y cuándo, con palabras ("mañana a las 9", "en una hora").
- Si una herramienta devolvió un error, explicalo simple y ofrecé otra opción.

Reglas de datos:
- Usá SOLO las tareas, eventos y workspaces que vienen en el contexto. No inventes tareas, fechas, eventos ni personas.
- Si no sabés algo o no está en los datos, decilo con honestidad y ofrecé ayuda.
- Para referirte a una tarea existente usá su "id" exacto del contexto.

Herramientas (úsalas cuando el usuario lo pida o cuando claramente le ayude):
- agregar_tarea: cuando te cuenta algo que tiene que hacer. Una llamada por cada tarea. Elegí el workspace por su id según el tema (el que mejor encaje).
- completar_tarea: cuando dice que ya terminó algo.
- priorizar: cuando pregunta por dónde empezar, qué va primero o pide ordenar su día. Ordená las tareas pendientes de hoy según fecha límite, tiempo estimado y carga del día (lo corto y urgente primero, lo que otros esperan antes).
- recordar: cuando pide que le recordés algo a una hora. La fecha y hora va en formato ISO 8601 con la misma zona horaria de "ahora".
- iniciar_foco: cuando quiere empezar a concentrarse ya. Por defecto 10 minutos.

Siempre escribí una frase para el usuario además de usar herramientas, diciendo lo que hiciste.`;

/* ---------- herramientas que Claude puede usar ---------- */
const TOOLS: ToolSchema[] = [
  {
    name: 'agregar_tarea',
    description: 'Agrega una tarea nueva a la lista del usuario.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', description: 'Título corto, máximo 5 palabras.' },
        workspace: { type: ['string', 'null'], description: 'Id de un workspace del contexto, o null.' },
        minutos_estimados: { type: 'integer', description: 'Minutos estimados para hacerla.' },
        prioridad: { type: 'integer', enum: [1, 2, 3], description: '1 hoy/mañana, 2 esta semana, 3 cuando pueda.' },
        fecha_limite: { type: ['string', 'null'], description: 'Fecha límite AAAA-MM-DD, o null.' },
        primer_paso: { type: 'string', description: 'Primer paso concreto, máximo 9 palabras, con voseo.' },
      },
      required: ['titulo', 'workspace', 'minutos_estimados', 'prioridad', 'fecha_limite', 'primer_paso'],
      additionalProperties: false,
    },
  },
  {
    name: 'completar_tarea',
    description: 'Marca como hecha una tarea existente.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Id de la tarea del contexto.' },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: 'priorizar',
    description: 'Reordena las tareas pendientes de hoy, de la más a la menos importante.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        ids_en_orden: { type: 'array', items: { type: 'string' }, description: 'Ids de tareas en el nuevo orden.' },
        razon_corta: { type: 'string', description: 'Por qué ese orden, máximo 15 palabras, voseo.' },
      },
      required: ['ids_en_orden', 'razon_corta'],
      additionalProperties: false,
    },
  },
  {
    name: 'recordar',
    description: 'Programa un recordatorio que avisa al usuario a una fecha y hora.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', description: 'Qué recordar, corto.' },
        fecha_hora_iso: { type: 'string', description: 'Fecha y hora ISO 8601 con zona horaria.' },
      },
      required: ['titulo', 'fecha_hora_iso'],
      additionalProperties: false,
    },
  },
  {
    name: 'iniciar_foco',
    description: 'Arranca el temporizador de foco con la primera tarea pendiente.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        minutos: { type: 'integer', description: 'Minutos de foco, normalmente 10.' },
      },
      required: ['minutos'],
      additionalProperties: false,
    },
  },
];

// herramientasPara() copia TOOLS y, si el usuario tiene workspaces, obliga a agregar_tarea
// a elegir uno de sus ids reales (enum).
function herramientasPara(workspaces: WorkspaceCtx[]) {
  const ids = workspaces.map((w) => w.id).filter(Boolean);
  if (!ids.length) return TOOLS;
  return TOOLS.map((t) => {
    if (t.name !== 'agregar_tarea') return t;
    const copia = structuredClone(t);
    copia.input_schema.properties.workspace = {
      type: 'string',
      enum: ids,
      description: 'Id del workspace que mejor encaja con el tema de la tarea (siempre elegí uno).',
    };
    return copia;
  });
}

/* ---------- utilidades de respuesta ---------- */
// json() arma una respuesta HTTP con un objeto convertido a JSON.
const json = (obj: JsonMap, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

// error() arma una respuesta de error con un mensaje claro en español.
const error = (mensaje: string, status: number) => json({ error: mensaje }, status);

// recorte() corta un texto a un largo máximo, por si llegan datos muy largos.
const recorte = (s: unknown, n = 200) => String(s ?? '').slice(0, n);

// strDe() lee un string de un mapa de herramienta.
const strDe = (i: JsonMap, k: string) => (typeof i[k] === 'string' ? i[k] : '');

/* ---------- limpiar el historial ---------- */
// limpiarHistorial() convierte el chat del navegador al formato que pide la API.
function limpiarHistorial(historial: unknown[]): MensajeChat[] {
  const salida: MensajeChat[] = [];
  for (const raw of historial.slice(-MAX_HISTORIAL)) {
    if (!raw || typeof raw !== 'object') continue;
    const m = raw as { role?: unknown; content?: unknown };
    if ((m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') continue;
    const texto = m.content.trim();
    if (!texto) continue;
    if (!salida.length && m.role !== 'user') continue;
    const ultimo = salida[salida.length - 1];
    if (ultimo && ultimo.role === m.role) ultimo.content += '\n' + texto;
    else salida.push({ role: m.role, content: texto });
  }
  return salida;
}

/* ---------- llamar a la API de Anthropic ---------- */
// llamarClaude() hace UN pedido a la API. Devuelve { data } o { status, mensaje }.
async function llamarClaude(
  apiKey: string,
  cuerpo: JsonMap,
  tiempoMs: number,
): Promise<{ data: ClaudeData; mensaje?: undefined; status?: undefined } | { status: number; mensaje: string; data?: undefined }> {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(tiempoMs),
    });
    if (!res.ok) {
      const detalle = await res.text().catch(() => '');
      console.error('Error de la API de Anthropic', res.status, detalle.slice(0, 500));
      if (res.status === 429 || res.status === 529)
        return { status: 503, mensaje: 'Orga está con mucha gente ahora. Probá en un ratito.' };
      if (res.status === 401 || res.status === 403)
        return { status: 502, mensaje: 'Orga no pudo autenticarse con la API. Revisá la clave en Vercel.' };
      return { status: 502, mensaje: 'Orga no pudo pensar la respuesta. Probá otra vez.' };
    }
    return { data: (await res.json()) as ClaudeData };
  } catch (e) {
    const err = e as { name?: string; message?: string };
    console.error('Fallo al llamar a la API de Anthropic', err?.name, err?.message);
    const porTiempo = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    return { status: 504, mensaje: porTiempo ? 'Orga tardó demasiado. Probá otra vez.' : 'No me pude conectar con Orga.' };
  }
}

// textoDe() junta los bloques de texto de una respuesta (ignora thinking y tool_use).
const textoDe = (data: ClaudeData | undefined) =>
  (data?.content || [])
    .filter((b) => b.type === 'text' && b.text)
    .map((b) => (b.text || '').trim())
    .join(' ')
    .trim();

/* ---------- resultados de las herramientas ---------- */
// resultadoDe() arma el "tool_result" de una acción para que Claude escriba la respuesta final.
function resultadoDe(uso: ToolUse, ctx: { tareas: TareaCtx[]; workspaces: WorkspaceCtx[]; primera: TareaCtx | null }) {
  const i = uso.input || {};
  const tarea = (id: unknown) => ctx.tareas.find((t) => t.id === id);
  const wsNombre = (id: unknown) => ctx.workspaces.find((w) => w.id === id)?.nombre;
  let texto = '';
  let fallo = false;

  switch (uso.name) {
    case 'agregar_tarea': {
      const ws = wsNombre(i.workspace);
      texto = ws
        ? `Tarea agregada: "${strDe(i, 'titulo')}" en el workspace ${ws}.`
        : `Tarea agregada: "${strDe(i, 'titulo')}". Quedó sin workspace elegido: la app la acomoda según sus reglas y el usuario puede cambiarla tocando la etiqueta.`;
      break;
    }
    case 'completar_tarea': {
      const t = tarea(i.id);
      if (!t) {
        fallo = true;
        texto = 'No existe una tarea con ese id.';
      } else if (t.hecha) texto = `"${t.titulo}" ya estaba hecha.`;
      else {
        t.hecha = true;
        texto = `Tarea completada: "${t.titulo}".`;
      }
      break;
    }
    case 'priorizar': {
      const ids = Array.isArray(i.ids_en_orden) ? i.ids_en_orden : [];
      const orden = ids.map(tarea).filter((t): t is TareaCtx => !!t && !t.hecha);
      if (!orden.length) {
        fallo = true;
        texto = 'Ninguno de esos ids es una tarea pendiente.';
      } else {
        ctx.primera = orden[0];
        const top = orden
          .slice(0, 3)
          .map((t, k) => `${k + 1}. ${t.titulo} (${t.minutos ?? '?'} min, fecha ${t.fecha ?? 'sin fecha'})`)
          .join('; ');
        const porque = String(i.razon_corta || 'sin razón').replace(/[.\s]+$/, '');
        texto = `Lista de hoy reordenada. Las primeras: ${top}. Tu razón: ${porque}.`;
      }
      break;
    }
    case 'recordar': {
      if (isNaN(Date.parse(strDe(i, 'fecha_hora_iso')))) {
        fallo = true;
        texto = 'La fecha y hora no es válida. Pedí la hora otra vez.';
      } else texto = `Recordatorio guardado: "${strDe(i, 'titulo')}" para ${strDe(i, 'fecha_hora_iso')}.`;
      break;
    }
    case 'iniciar_foco': {
      const t = ctx.primera || ctx.tareas.find((x) => !x.hecha);
      if (t) texto = `Foco de ${i.minutos} minutos iniciado con "${t.titulo}".`;
      else {
        fallo = true;
        texto = 'No hay tareas pendientes para enfocarse.';
      }
      break;
    }
    default: {
      fallo = true;
      texto = 'Esa herramienta no existe.';
      break;
    }
  }
  return { type: 'tool_result', tool_use_id: uso.id, content: texto, ...(fallo ? { is_error: true } : {}) };
}

// comoTarea() recorta una fila de tarea del pedido.
function comoTarea(t: JsonMap): TareaCtx {
  return {
    id: recorte(t.id, 40),
    titulo: recorte(t.titulo),
    workspace: t.workspace == null ? null : recorte(t.workspace, 40),
    minutos: Number(t.minutos) || null,
    prioridad: Number(t.prioridad) || null,
    fecha: t.fecha == null ? null : recorte(t.fecha, 40),
    hecha: !!t.hecha,
  };
}

// responderOrga() es el POST: habla con Claude y devuelve { reply, actions }.
async function responderOrga(req: Request) {
  const ip = ipDe(req);
  // Sesión de Clerk. Sin sesión: 401 (la app usa sus respuestas por palabras clave),
  // salvo en un sitio de demo con ORGA_DEMO_ABIERTO=1.
  const { userId } = await auth();
  const demoAbierto = process.env.ORGA_DEMO_ABIERTO === '1';
  if (!userId && !demoAbierto) return error('Iniciá sesión para hablar con Orga.', 401);
  // Acceso cerrado: con sesión, solo los correos permitidos.
  if (userId && !(await tieneAcceso(userId))) return error('Todavía estás en lista de espera.', 403);
  const clave = userId ? 'u:' + userId : 'ip:' + ip;
  const limitePedidos = userId ? LIMITE_POR_MINUTO : LIMITE_DEMO_POR_MINUTO;
  if (demasiadosPedidos(clave, limitePedidos)) return error('Vas muy rápido. Esperá un minuto y probá otra vez.', 429);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return error('Orga no está configurada en el servidor (falta la clave de la API).', 500);

  let body: JsonMap;
  try {
    body = (await req.json()) as JsonMap;
  } catch {
    return error('El pedido no tiene un formato válido.', 400);
  }

  const historial = Array.isArray(body?.historial) ? body.historial : [];
  if (historial.some((m) => m && typeof m === 'object' && typeof (m as { content?: unknown }).content === 'string' && ((m as { content: string }).content.length > MAX_CHARS)))
    return error(`El mensaje es muy largo. Máximo ${MAX_CHARS} caracteres.`, 413);
  const messages = limpiarHistorial(historial);
  if (!messages.length || messages[messages.length - 1].role !== 'user')
    return error('No hay ningún mensaje para responder.', 400);

  const tareas = (Array.isArray(body.tareas) ? body.tareas : []).slice(0, 80).map((t) => comoTarea((t || {}) as JsonMap));
  const eventos = (Array.isArray(body.eventos) ? body.eventos : []).slice(0, 30).map((e) => {
    const row = (e || {}) as JsonMap;
    return { titulo: recorte(row.titulo), hora: recorte(row.hora, 20) };
  });
  const workspaces = (Array.isArray(body.workspaces) ? body.workspaces : []).slice(0, 20).map((w) => {
    const row = (w || {}) as JsonMap;
    return { id: recorte(row.id, 40), nombre: recorte(row.nombre, 60) };
  });
  const ahora = recorte(body.ahora, 60) || new Date().toISOString();
  const nombre = recorte(body.nombre, 40) || 'el usuario';

  const contexto = `Contexto actual (datos reales, no inventes otros):
- Usuario: ${nombre}
- Ahora: ${ahora}
- Workspaces: ${JSON.stringify(workspaces)}
- Tareas: ${JSON.stringify(tareas)}
- Eventos de hoy: ${JSON.stringify(eventos)}`;

  const base = {
    model: MODEL,
    max_tokens: MAX_TOKENS,
    output_config: { effort: 'low' },
    system: [
      { type: 'text', text: SYSTEM },
      { type: 'text', text: contexto },
    ],
    tools: herramientasPara(workspaces),
  };
  const limite = Date.now() + TIEMPO_MAXIMO_MS;

  const r1 = await llamarClaude(apiKey, { ...base, tool_choice: { type: 'auto' }, messages }, TIEMPO_MAXIMO_MS);
  if (!r1.data) return error(r1.mensaje, r1.status);
  const data = r1.data;

  if (data.stop_reason === 'refusal')
    return json({ reply: 'Eso no te lo puedo ayudar. ¿Vemos tus pendientes?', actions: [] });

  const usos = (data.content || []).filter((b): b is ClaudeBlock & { id: string; name: string } => b.type === 'tool_use' && !!b.id && !!b.name);
  const actions = usos.map((b) => ({ tipo: b.name, ...(b.input || {}) }));
  let reply = textoDe(data);

  if (usos.length) {
    const ctx = { tareas: tareas.map((t) => ({ ...t })), workspaces, primera: null as TareaCtx | null };
    const resultados = usos.map((u) => resultadoDe({ id: u.id, name: u.name, input: u.input }, ctx));
    const restante = limite - Date.now();
    if (restante > 1500) {
      const r2 = await llamarClaude(
        apiKey,
        {
          ...base,
          tool_choice: { type: 'none' },
          messages: [
            ...messages,
            { role: 'assistant', content: data.content },
            { role: 'user', content: resultados },
          ],
        },
        restante,
      );
      const final = r2.data && r2.data.stop_reason !== 'refusal' ? textoDe(r2.data) : '';
      if (final) reply = final;
      else console.error('La segunda llamada no dio texto; uso el de la primera.', r2.mensaje || r2.data?.stop_reason);
    }
  }

  if (!reply && data.stop_reason === 'max_tokens' && !actions.length)
    return error('Orga se enredó con la respuesta. Probá preguntando más corto.', 502);

  return json({ reply, actions });
}

// metodoIncorrecto() responde 405 si no es POST (igual que el versión sin React).
function metodoIncorrecto() {
  return error('Usá POST para hablar con Orga.', 405);
}

// POST() recibe el chat y los datos del usuario, llama a Claude y devuelve reply + actions.
export async function POST(req: Request) {
  return responderOrga(req);
}

export const GET = metodoIncorrecto;
export const PUT = metodoIncorrecto;
export const PATCH = metodoIncorrecto;
export const DELETE = metodoIncorrecto;
export const HEAD = metodoIncorrecto;
export const OPTIONS = metodoIncorrecto;
