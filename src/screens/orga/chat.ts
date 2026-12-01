/* =========================================================
   ORGAAA · CHAT CON ORGA ("Hey Orga")
   Una conversación: escribís o hablás, Orga contesta (y habla si le hablaste).
   Dos tipos de mensaje:
   · Preguntas ("¿qué tengo hoy?", "terminé") → responde con tus tareas reales (voz.ts → responder)
   · Pendientes sueltos ("mañana tengo parcial y pagar internet") → los separa en tareas
     y te deja agregarlas con un botón (borrador dentro del chat).
   Primero le pregunta a Claude (voz.ts → preguntarAClaude). Claude contesta con texto y
   acciones (agregar, completar, priorizar, recordar, enfocarse) que aquí se aplican.
   Si no hay servidor, usa el respaldo de palabras clave.
   ========================================================= */
import { cap, classify, findT, openT, uid, userName, wsById, wsName } from '@/lib/core';
import { CANNED } from '@/lib/data';
import { detener, hablar, oir, preguntarAClaude, responder, Voz, type OrgaAction, type PreguntarOk } from '@/lib/voz';
import { aiErr } from '@/state/ai';
import { done } from '@/state/actions';
import { S, setS } from '@/state/store';
import type { ChatMsg, Reminder, Task } from '@/state/types';
import { setUI, toast, UI } from '@/state/ui';

// Frases para tocar cuando el chat está vacío.
export const SUGIERE = ['¿Qué tengo que hacer hoy?', '¿Qué sigue?', '¿Qué hay mañana?', '¿Quién me escribió?'];

// Tarea que Orga sacó de un texto (todavía no está en S.tasks).
export type DraftTarea = {
  titulo: string;
  prioridad: number;
  minutos: number;
  cuando: string | null;
  consejo: string;
  ws?: string | null;
  porque?: string;
  _src?: string;
};

// Borrador dentro de un mensaje de Orga: lista para agregar o ya agregada.
export type ChatDraft = {
  tareas: DraftTarea[];
  added: boolean;
};

// Acciones que Claude puede mandar (las demás se ignoran).
type AccionTipo = 'agregar_tarea' | 'completar_tarea' | 'priorizar' | 'recordar' | 'iniciar_foco';

// dictDicho junta el dictado de Claude (parcial + final) hasta que deja de escuchar.
let dictDicho = '';
// dictListo evita registrar dos veces los callbacks si Chrome llama setupDict de nuevo.
let dictListo = false;

// norm() baja a minúsculas y quita acentos, para comparar sin sufrir con "mañana" vs "manana".
function norm(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// chatLabel() arma el texto de la etiqueta del encabezado según lo que esté pasando.
export function chatLabel(o = UI().orga) {
  return o.listening ? 'Te escucho…' : o.busy ? 'Orga está pensando…' : 'Preguntale o contale tus pendientes';
}

// strList() se queda solo con los strings de un arreglo desconocido (ids de Claude).
function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

// asDraft() lee el borrador de un mensaje guardado (el campo es unknown en ChatMsg).
export function asDraft(m: ChatMsg): ChatDraft | null {
  const d = m.draft;
  if (!d || typeof d !== 'object') return null;
  const tareas = (d as ChatDraft).tareas;
  if (!Array.isArray(tareas)) return null;
  return d as ChatDraft;
}

// idsOf() lee los ids de tareas que van como tarjetas debajo del mensaje.
export function idsOf(m: ChatMsg): string[] {
  return strList(m.ids);
}

// topOf() lee los ids del top 3 al priorizar.
export function topOf(m: ChatMsg): string[] {
  return strList(m.top);
}

// tipoDe() valida el nombre de una acción de Claude.
function tipoDe(t: unknown): AccionTipo | null {
  const k = String(t);
  switch (k) {
    case 'agregar_tarea':
    case 'completar_tarea':
    case 'priorizar':
    case 'recordar':
    case 'iniciar_foco':
      return k;
    default:
      return null;
  }
}

// esPendiente() decide si lo que escribiste es una lista de cosas por hacer (para ordenar)
// o una pregunta/orden para Orga. Regla simple: si pregunta, es pregunta; si dice "tengo que",
// "acordate", "agregá"... o trae varias partes, son pendientes.
function esPendiente(txt: string) {
  const t = norm(txt).replace(/^(hey|ey|oye|hola)[ ,]+(orga|orca|olga)[ ,]*/, '');
  // Por voz no llegan signos de pregunta, así que buscamos palabras de pregunta en cualquier parte.
  if (/\?/.test(txt)) return false;
  if (/(que tengo|que hago|que hay|que sigue|que me toca|cuales|cual es|cuantas|cuanto|quien|como voy|dime|decime|dijeras|dices|recomiend|sugier|por donde|empiez|no te entendi|no entendi|pendientes que)/.test(t))
    return false;
  if (/^(que|cual|como|donde|cuando|termine|ya termine|listo|marca|empecemos|arranquemos|ayuda|hola|gracias)\b/.test(t)) return false;
  return /(tengo que|hay que|acordate|acuerdame|recordame|recuerdame|anota|agrega|apunta|necesito|debo|me pidio|tengo parcial|entregar|pagar|comprar|llamar)/.test(t);
}

// limpiarPedido() quita el "acordate de", "anotá que"... para que el título quede limpio.
function limpiarPedido(txt: string) {
  return txt
    .replace(/^\s*(hey,?\s*orga[,:]?\s*)/i, '')
    .replace(/^(acordate|acuérdame|acuerdame|recordame|recordáme|recuérdame|anotá|anota|agregá|agrega|apuntá|apunta)(\s+(de|que))?\s+/i, '');
}

// asTarea() normaliza un objeto que vino de la IA o del parseo local.
function asTarea(x: unknown, src: string): DraftTarea {
  const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
  return {
    titulo: typeof o.titulo === 'string' ? o.titulo : '',
    prioridad: Number(o.prioridad) || 2,
    minutos: Number(o.minutos) || 20,
    cuando: typeof o.cuando === 'string' ? o.cuando : null,
    consejo: typeof o.consejo === 'string' ? o.consejo : CANNED[0],
    ws: typeof o.ws === 'string' ? o.ws : null,
    porque: typeof o.porque === 'string' ? o.porque : undefined,
    _src: typeof o._src === 'string' ? o._src : src,
  };
}

/* Separador sin IA (modo demo o sin conexión) */
// localParse() separa el texto en tareas SIN IA, con expresiones regulares (regex):
// corta por comas, puntos, 'también', 'y + nombre'... y busca días (hoy, mañana, viernes).
function localParse(text: string): { resumen: string; tareas: DraftTarea[] } {
  const parts = text
    .replace(/^\s*hey,?\s*orga[,:]?\s*/i, '')
    .split(
      /\s*(?:,|\.|;|\by además\b|\btambién\b|\by luego\b|\by que\b|\by\s+(?=[A-ZÁÉÍÓÚ])|\by\s+(?=(?:el\s+)?(?:hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|domingo)\s)|\n)\s*/,
    )
    .map((s) => s.trim())
    .filter((s) => s.split(' ').length >= 3);
  const day = (p: string) =>
    (p.match(/\b(hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|domingo|antes del \d+)\b/i) || [])[0] || null;
  const tareas = parts
    .map((p) => {
      const d = day(p);
      let t = p
        .replace(/^([A-ZÁÉÍÓÚ][a-záéíóúñ]+)\s+me\s+(pidió|dijo que|mandó)\s+/, '')
        .replace(
          /^(y\s+)?(que\s+)?((el\s+)?(hoy|mañana|lunes|martes|miércoles|jueves|viernes|sábado|domingo)\s+)?(que\s+)?(tengo que|hay que|acordate que|me pidió|necesito|debo)?\s*/i,
          '',
        )
        .replace(/^(que\s+)?(tengo que|hay que)\s*/i, '');
      t = t
        .replace(/\b(hoy|mañana)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^(el|la|los|las|un|una)\s+/i, '');
      t = t
        .split(' ')
        .slice(0, 4)
        .join(' ')
        .replace(/\s+(de|y|el|la|los|las|a|al|para|con|que|por|me|antes|del|mi|tu|su)$/i, '')
        .replace(/\s+(de|y|el|la|a|al)$/i, '');
      return {
        titulo: cap(t),
        prioridad: /hoy|mañana/i.test(p) ? 1 : d ? 2 : 3,
        minutos: 20,
        cuando: d ? cap(d) : null,
        consejo: CANNED[0],
        _src: p,
      } satisfies DraftTarea;
    })
    .sort((a, b) => a.prioridad - b.prioridad);
  return {
    resumen: tareas.length ? `Empezá por: ${tareas[0].titulo.toLowerCase()}.` : 'No encontré tareas.',
    tareas,
  };
}

// parsear() separa el texto en tareas. Con IA (dentro de Claude) usa un prompt; sin IA, localParse() con regex.
async function parsear(text: string): Promise<{ resumen: string; tareas: DraftTarea[] }> {
  let r: { resumen: string; tareas: DraftTarea[] } | null = null;
  const sample = UI().ai.sample;
  if (sample) {
    try {
      // sample.json es la API externa de Claude; el shape lo validamos abajo.
      const raw: any = await sample.json(`Sos Orga. El usuario (universitario salvadoreño) dictó esto, desordenado:
"""${text}"""
Sus workspaces (asigná cada tarea al que corresponda según personas y palabras clave; si no estás seguro usá null):
${JSON.stringify(S().workspaces.map((w) => ({ id: w.id, nombre: w.name, tipo: w.type, personas: w.people, palabras: w.keywords })))}
Extraé cada pendiente. Respondé SOLO JSON: {"resumen":"máx 8 palabras, voseo, ej: Empezá por el ensayo.","tareas":[{"titulo":"máx 4 palabras","prioridad":1,"minutos":20,"cuando":"una palabra como Mañana o Sáb, o null","consejo":"primer paso, máx 9 palabras, voseo","ws":"id del workspace o null","porque":"máx 3 palabras"}]}
prioridad 1 = hoy/mañana, 2 = esta semana, 3 = cuando pueda. Ordená de más a menos prioritaria.`);
      if (raw && Array.isArray(raw.tareas)) {
        r = {
          resumen: typeof raw.resumen === 'string' ? raw.resumen : '',
          tareas: raw.tareas.map((x: unknown) => asTarea(x, text)),
        };
      }
    } catch (e) {
      aiErr(e);
    }
  }
  if (!r) r = localParse(limpiarPedido(text));
  // Si la frase era una sola tarea corta, localParse puede no encontrar nada: la tomamos entera.
  if (!r.tareas.length && text.split(' ').length >= 2) {
    const t = limpiarPedido(text).replace(/[.!]$/, '');
    r.tareas = [{ titulo: cap(t.split(' ').slice(0, 5).join(' ')), prioridad: 2, minutos: 15, cuando: null, consejo: CANNED[0], _src: t }];
    r.resumen = '';
  }
  // Las que la IA no asignó, las clasifica Orga con sus reglas (canal 3, persona 2, palabra 1).
  r.tareas.forEach((t) => {
    if (!t.ws || !wsById(t.ws)) {
      const c = classify(t._src || t.titulo, null);
      t.ws = c.ws;
      t.porque = c.why;
    }
  });
  return r;
}

// conversar() se usa cuando Orga no entendió y hay IA: responde libre, corto, con tus tareas como contexto.
async function conversar(text: string) {
  const sample = UI().ai.sample;
  if (!sample) return '';
  const tareas = openT()
    .slice(0, 8)
    .map((t) => `${t.title} (${t.min} min, ${wsName(t.ws)})`)
    .join('; ');
  const r = await sample(
    `Sos Orga, asistente de organización de ${userName()}, universitario salvadoreño. Voseo, directo, cálido, sin culpa. Respondé en máximo 2 frases cortas (se van a leer en voz alta). Sin listas ni emojis.
Sus pendientes de hoy: ${tareas || 'ninguno'}.
Mensaje: "${text}"`,
    { modelTier: 'quick', cache: false },
  );
  return (r.text || '').trim();
}

// dayOf() convierte "Mañana", "Vie", "viernes"… en días desde hoy (0 hoy, 1 mañana…).
function dayOf(c: string | null | undefined) {
  const k = (c || '').toLowerCase();
  if (!k || k === 'hoy') return 0;
  if (k === 'mañana') return 1;
  const d = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'].findIndex((x) => x.startsWith(k.slice(0, 3)));
  return d < 0 ? 2 : (d - new Date().getDay() + 7) % 7;
}

// nuevaTarea() crea UNA tarea y la mete en tu lista. La usan los borradores del chat y las acciones de Claude.
function nuevaTarea(t: DraftTarea, i = 0, day = dayOf(t.cuando)): Task {
  const prio = t.prioridad === 1 || t.prioridad === 2 || t.prioridad === 3 ? t.prioridad : 2;
  const tarea: Task = {
    id: uid('t'),
    ws: t.ws ?? null,
    title: t.titulo,
    src: 'voz',
    from: 'Vos',
    due: t.cuando || 'Esta semana',
    day,
    prio,
    ord: t.prioridad === 1 ? -2 + i * 0.01 : 40 + i,
    min: +t.minutos || 15,
    start: t.consejo || CANNED[0],
  };
  setS((s) => {
    s.tasks.push(tarea);
  });
  return tarea;
}

// fechaLimite() convierte "AAAA-MM-DD" (o null) en lo que usa la app:
// day = días desde hoy (0 hoy, 1 mañana…) y due = etiqueta corta ("Hoy", "Mañana", "Vie", "12/12").
function fechaLimite(iso: unknown, prioridad: unknown) {
  const fecha = typeof iso === 'string' ? iso : '';
  const prio = Number(prioridad);
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return prio === 1 ? { day: 0, due: 'Hoy' } : { day: 2, due: 'Esta semana' };
  const [y, mo, d] = fecha.split('-').map(Number);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const day = Math.max(0, Math.round((new Date(y, mo - 1, d).getTime() - hoy.getTime()) / 86400000));
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const due = day === 0 ? 'Hoy' : day === 1 ? 'Mañana' : day < 7 ? DIAS[new Date(y, mo - 1, d).getDay()] : `${d}/${mo}`;
  return { day, due };
}

// cuandoTxt() dice una hora como la diría una persona: "hoy a las 3:30 p. m." o "el viernes a las 9:00 a. m.".
function cuandoTxt(ms: number) {
  const f = new Date(ms);
  const hora = f.toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' });
  const hoy = new Date();
  const manana = new Date();
  manana.setDate(hoy.getDate() + 1);
  if (f.toDateString() === hoy.toDateString()) return `hoy a las ${hora}`;
  if (f.toDateString() === manana.toDateString()) return `mañana a las ${hora}`;
  return `el ${f.toLocaleDateString('es-SV', { weekday: 'long', day: 'numeric' })} a las ${hora}`;
}

// aplicarAccion() ejecuta UNA acción de Claude. Devuelve lo que hay que mostrar en el chat.
function aplicarAccion(
  tipo: AccionTipo,
  a: OrgaAction,
  i: number,
): { ids: string[]; hecho: string[]; razon: string; top: string[]; avisos: boolean } {
  const ids: string[] = [];
  const hecho: string[] = [];
  let razon = '';
  let top: string[] = [];
  let avisos = false;
  switch (tipo) {
    case 'agregar_tarea': {
      const fecha = fechaLimite(a.fecha_limite, a.prioridad);
      const wsId = typeof a.workspace === 'string' ? a.workspace : '';
      const titulo = typeof a.titulo === 'string' ? a.titulo : '';
      const ws = wsById(wsId) ? wsId : classify(titulo, null).ws;
      const t = nuevaTarea(
        {
          titulo,
          ws,
          prioridad: Number(a.prioridad) || 2,
          minutos: Number(a.minutos_estimados) || 15,
          cuando: fecha.due,
          consejo: typeof a.primer_paso === 'string' ? a.primer_paso : CANNED[0],
        },
        i,
        fecha.day,
      );
      ids.push(t.id);
      hecho.push(`Agregué ${t.title}.`);
      break;
    }
    case 'completar_tarea': {
      const id = typeof a.id === 'string' ? a.id : '';
      const t = findT(id);
      if (t && !t.done) {
        done(t.id);
        ids.push(t.id);
        hecho.push(`Listo, cerré ${t.title}.`);
      }
      break;
    }
    case 'priorizar': {
      const ordenIds = strList(a.ids_en_orden);
      setS((s) => {
        const orden = ordenIds.map((id) => s.tasks.find((x) => x.id === id)).filter((t): t is Task => !!t && !t.done);
        orden.forEach((t, k) => {
          t.ord = k - 1000;
          t.prio = k < 3 ? 1 : k < 5 ? 2 : 3;
          t.moved = false;
        });
      });
      const orden = ordenIds.map((id) => findT(id)).filter((t): t is Task => !!t && !t.done);
      top = orden.slice(0, 3).map((t) => t.id);
      razon = typeof a.razon_corta === 'string' ? a.razon_corta : '';
      if (orden[0]) hecho.push(`Empezá por ${orden[0].title}.`);
      break;
    }
    case 'recordar': {
      const iso = typeof a.fecha_hora_iso === 'string' ? a.fecha_hora_iso : '';
      const cuando = Date.parse(iso);
      const titulo = typeof a.titulo === 'string' ? a.titulo : '';
      if (!isNaN(cuando)) {
        const rec: Reminder = { id: uid('r'), titulo, cuando, avisado: false };
        setS((s) => {
          if (!s.reminders) s.reminders = [];
          s.reminders.push(rec);
        });
        avisos = true;
        hecho.push(`Te aviso ${cuandoTxt(cuando)}: ${titulo}.`);
      }
      break;
    }
    case 'iniciar_foco': {
      const foco = openT()[0];
      if (foco) {
        const min = Math.min(120, Math.max(1, Math.round(Number(a.minutos)) || 10));
        setS((s) => {
          const task = s.tasks.find((x) => x.id === foco.id);
          if (task) task.moved = false;
          s.focus = { id: foco.id, start: Date.now(), dur: min * 60000 };
        });
        ids.push(foco.id);
        hecho.push(`Dale, ${min} minutos con ${foco.title}. ${foco.start}`);
      }
      break;
    }
    default: {
      const _n: never = tipo;
      return _n;
    }
  }
  return { ids, hecho, razon, top, avisos };
}

// aplicarAcciones() recibe { reply, actions } del servidor, ejecuta cada acción
// con la lógica que ya tiene la app, y devuelve el mensaje de Orga para el chat.
function aplicarAcciones(r: PreguntarOk): ChatMsg {
  const ids: string[] = [];
  const hecho: string[] = [];
  let razon = '';
  let top: string[] = [];
  let avisos = false;

  r.actions.forEach((a, i) => {
    try {
      const tipo = tipoDe(a.tipo);
      if (!tipo) return;
      const out = aplicarAccion(tipo, a, i);
      ids.push(...out.ids);
      hecho.push(...out.hecho);
      if (out.razon) razon = out.razon;
      if (out.top.length) top = out.top;
      if (out.avisos) avisos = true;
    } catch (e) {
      console.warn('Orga: no pude aplicar la acción', a && a.tipo, e);
    }
  });

  const text = r.reply || hecho.join(' ') || 'Listo.';
  return { who: 'orga', text, ids: [...new Set(ids)].filter((id) => !top.includes(id)), top, razon, avisos };
}

// respaldo() es el chat SIN Claude (modo Demo): decide si es una lista de pendientes o una pregunta
// y responde con las reglas de palabras clave. Devuelve el mensaje de Orga.
async function respaldo(text: string): Promise<ChatMsg> {
  await new Promise((x) => setTimeout(x, 450));
  if (esPendiente(text)) {
    const r = await parsear(text);
    const n = r.tareas.length;
    return {
      who: 'orga',
      text: n
        ? `Encontré ${n} ${n === 1 ? 'cosa' : 'cosas'}. ${r.resumen || ''} ${n === 1 ? '¿La agrego?' : '¿Las agrego?'}`.replace(/\s+/g, ' ')
        : 'No encontré tareas ahí. Contame de nuevo con un poco más de detalle.',
      draft: n ? { tareas: r.tareas, added: false } : null,
    };
  }
  const r = responder(text);
  let texto = r.texto;
  if (r.noEntendi && UI().ai.sample) {
    try {
      texto = (await conversar(text)) || texto;
    } catch (e) {
      aiErr(e);
    }
  }
  return { who: 'orga', text: texto, ids: r.items.map((x) => x.id) };
}

// enviar() es el corazón del chat: agrega tu mensaje, le pregunta a Claude y agrega la respuesta de Orga.
// Si Claude no está disponible, usa el respaldo de palabras clave (respaldo()).
// porVoz = true si lo dijiste hablando → Orga también contesta hablando.
export async function enviar(texto: string, porVoz = false): Promise<void> {
  const text = (texto || '').trim();
  if (!text || UI().orga.busy) return;
  setUI((u) => {
    u.orga.err = '';
    u.orga.busy = true;
  });
  setS((s) => {
    if (!s.chat) s.chat = [];
    s.chat.push({ who: 'yo', text, voz: porVoz });
  });
  let m: ChatMsg;
  try {
    const r = await preguntarAClaude();
    if (r && 'aviso' in r) {
      m = { who: 'orga', text: r.aviso };
    } else if (r) {
      setUI((u) => {
        u.orga.claude = true;
      });
      m = aplicarAcciones(r);
    } else {
      setUI((u) => {
        u.orga.claude = false;
      });
      m = await respaldo(text);
    }
  } catch (e) {
    console.warn('Orga: falló el envío, uso el respaldo.', e);
    setUI((u) => {
      u.orga.claude = false;
    });
    m = await respaldo(text);
  }
  setS((s) => {
    if (!s.chat) s.chat = [];
    s.chat.push(m);
    if (s.chat.length > 40) s.chat = s.chat.slice(-40);
  });
  setUI((u) => {
    u.orga.busy = false;
  });
  if (porVoz) hablar(m.text);
}

// agregarBorrador() mete en tu lista las tareas del borrador del mensaje número mi.
export function agregarBorrador(mi: number) {
  const m = S().chat?.[mi];
  const d = m ? asDraft(m) : null;
  if (!m || !d || d.added) return;
  d.tareas.forEach((t, i) => nuevaTarea(t, i));
  setS((s) => {
    const msg = s.chat?.[mi];
    const draft = msg ? asDraft(msg) : null;
    if (draft) draft.added = true;
  });
  toast(`✳ ${d.tareas.length} agregadas`);
}

// chatDrop() tira el mensaje número mi (el botón "Descartar" del borrador).
export function chatDrop(mi: number) {
  setS((s) => {
    if (!s.chat) return;
    s.chat.splice(mi, 1);
  });
}

// chatWs() rota el workspace de una tarea del borrador (incluye "sin asignar").
export function chatWs(mi: number, i: number) {
  setS((s) => {
    const d = s.chat?.[mi] ? asDraft(s.chat[mi]) : null;
    const t = d?.tareas[i];
    if (!t) return;
    const ids: (string | null)[] = [...s.workspaces.map((w) => w.id), null];
    const cur = t.ws ?? null;
    t.ws = ids[(ids.indexOf(cur) + 1) % ids.length];
  });
}

// chatClear() borra la charla guardada ("Nueva charla").
export function chatClear() {
  setS((s) => {
    s.chat = [];
  });
}

// pedirAvisos() pide permiso para las notificaciones de los recordatorios (tiene que ser un toque).
export async function pedirAvisos(): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    toast('Este navegador no tiene avisos. Te aviso en el chat.');
    return;
  }
  const p = await Notification.requestPermission();
  toast(p === 'granted' ? '✓ Avisos activados' : 'Sin permiso: te aviso solo en el chat');
}

// revisarRecordatorios() mira si a algún recordatorio ya le llegó la hora.
// Si sí: mensaje en el chat, toast y notificación del navegador (si diste permiso).
export function revisarRecordatorios(): void {
  const ahora = Date.now();
  const fired: Reminder[] = [];
  setS((s) => {
    const rec = s.reminders;
    if (!rec?.length) return;
    rec.forEach((r) => {
      if (r.avisado || r.cuando > ahora) return;
      r.avisado = true;
      fired.push({ ...r, avisado: true });
      const tarde = ahora - r.cuando > 5 * 60000;
      const texto = tarde ? `Este era para hace un rato: ${r.titulo}. Todavía estás a tiempo.` : `Recordatorio: ${r.titulo}.`;
      if (!s.chat) s.chat = [];
      s.chat.push({ who: 'orga', text: texto });
    });
    if (fired.length) s.reminders = rec.filter((r) => !r.avisado || ahora - r.cuando < 86400000);
  });
  fired.forEach((r) => {
    toast('⏰ ' + r.titulo);
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Orga', { body: r.titulo });
      } catch {
        /* algunos navegadores bloquean Notification sin gesto */
      }
    }
  });
}

// listoMic() apaga el micrófono, limpia el texto a medias y manda lo que se dijo (si hubo).
function listoMic(txt: string) {
  setUI((u) => {
    u.orga.listening = false;
    u.orga.partial = '';
  });
  if (txt) void enviar(txt, true);
}

// chatMic() prende o apaga el micrófono. Usa el dictado de Claude si existe; si no, el del navegador.
export function chatMic(): void {
  if (UI().orga.listening) {
    const dict = UI().ai.dict;
    if (dict?.stop) {
      void Promise.resolve(dict.stop()).catch(() => {});
      return;
    }
    detener();
    // En la versión sin React detener() anulaba onend y el UI podía quedar en "escuchando".
    // Acá apagamos listening al toque si el usuario cortó a propósito.
    setUI((u) => {
      u.orga.listening = false;
      u.orga.partial = '';
    });
    return;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) speechSynthesis.cancel();
  setUI((u) => {
    u.orga.err = '';
  });
  const dict = UI().ai.dict;
  if (dict?.start) {
    setUI((u) => {
      u.orga.listening = true;
    });
    void Promise.resolve(dict.start()).catch((e: unknown) => {
      if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'not_granted') {
        setUI((u) => {
          u.ai.dict = null;
        });
      }
      setUI((u) => {
        u.orga.listening = false;
        u.orga.err = 'Sin micrófono. Escribí.';
      });
    });
    return;
  }
  if (!Voz.soporta) {
    setUI((u) => {
      u.orga.err = Voz.ERR['no-soporte'];
    });
    return;
  }
  setUI((u) => {
    u.orga.listening = true;
  });
  oir({
    parcial: (t) => {
      setUI((u) => {
        u.orga.partial = t;
      });
    },
    final: listoMic,
    fin: () => {
      setUI((u) => {
        u.orga.err = Voz.ERR['no-speech'];
      });
      listoMic('');
    },
    error: (c) => {
      setUI((u) => {
        u.orga.err = Voz.ERR[c] || 'No pude usar el micrófono. Escribí.';
      });
      listoMic('');
    },
  });
}

// setupDict() conecta el dictado de Claude con el chat: texto parcial en la barra, y al terminar se envía.
export function setupDict(): void {
  const dict = UI().ai.dict;
  if (!dict || dictListo) return;
  dictListo = true;
  dictDicho = '';
  dict.onPartial(({ text }) => {
    const next = (dictDicho + ' ' + text).trim();
    setUI((u) => {
      u.orga.partial = next;
    });
  });
  dict.onFinal(({ text }) => {
    dictDicho = (dictDicho + ' ' + text).trim();
  });
  dict.onState(({ state }) => {
    if (state === 'listening') return;
    if (UI().orga.listening) {
      setUI((u) => {
        u.orga.listening = false;
      });
      const txt = dictDicho;
      dictDicho = '';
      if (txt) void enviar(txt, true);
    }
  });
}
