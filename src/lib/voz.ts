/* =========================================================
   ORGAAA · VOZ Y CEREBRO DE ORGA
   Aquí viven las piezas que usa el chat (screens/orga):
   · preguntarAClaude() = el cerebro principal: le pregunta a Claude a través
                          del servidor (/api/orga)
   · responder()        = el cerebro de respaldo: palabras clave, sin internet ni servidor
   · oir()              = el oído: micrófono → texto
   · hablar()           = la boca: texto → voz
   La voz usa las funciones que ya trae el navegador (Web Speech API):
   · SpeechRecognition  = oído  (voz → texto)
   · speechSynthesis    = boca  (texto → voz)
   La clave de la API de Claude NO está aquí: vive en el servidor.
   Funciona en Chrome, Edge y Safari.
   Firefox no tiene reconocimiento de voz: ahí quedan los botones de ejemplo.
   ========================================================= */
import { done } from '@/state/actions';
import { dayStr, openT, srcOn, userName, vis, wsOk } from '@/lib/core';
import { S, setS } from '@/state/store';
import { closeAll, toast } from '@/state/ui';
import type { CalEvent, InboxMsg, Task } from '@/state/types';

const ORGA_URL = '/api/orga';
const ORGA_ESPERA_MS = 12000;

type SRInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onspeechend: (() => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SRCtor = new () => SRInstance;

// srCtor() devuelve el constructor de reconocimiento de voz (Chrome usa webkit...).
function srCtor(): SRCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as Window & { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}

let rec: SRInstance | null = null;
let vozVoice: SpeechSynthesisVoice | null = null;

export type RespuestaOrga = { texto: string; items: Task[]; noEntendi?: boolean };
export type OirCbs = {
  parcial?: (t: string) => void;
  final?: (t: string) => void;
  fin?: () => void;
  error?: (c: string) => void;
};
export type OrgaAction = { tipo: string; [k: string]: unknown };
export type PreguntarOk = { reply: string; actions: OrgaAction[] };
export type PreguntarAviso = { aviso: string };
export type PreguntarResult = PreguntarOk | PreguntarAviso | null;

/* ---------- utilidades de texto ---------- */
// norm() baja a minúsculas y quita acentos, para comparar sin sufrir con "mañana" vs "manana".
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
// has() pregunta si el texto contiene alguna de estas palabras.
const has = (t: string, words: string[]) => words.some((w) => t.includes(w));
// dur() convierte minutos a como lo diría una persona: 90 → "una hora y media".
function dur(m: number) {
  if (m < 60) return `${m} minutos`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  const hs = h === 1 ? 'una hora' : `${h} horas`;
  return r === 0 ? hs : r === 30 ? `${hs} y media` : `${hs} y ${r} minutos`;
}
// lista() une ["a","b","c"] como "a, b y c".
const lista = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);

// resumenHoy() arma la respuesta del día: cuántas cosas, cuáles, y por cuál empezar (y por qué).
function resumenHoy(abiertas: Task[], eventos: CalEvent[], evTxt: (a: CalEvent[]) => string): RespuestaOrga {
  const top = abiertas[0];
  const otras = abiertas.slice(1, 3).map((x) => x.title);
  const resto = abiertas.length - 1 - otras.length;
  const DIAS: Record<string, string> = {
    lun: 'el lunes',
    mar: 'el martes',
    mie: 'el miércoles',
    jue: 'el jueves',
    vie: 'el viernes',
    sab: 'el sábado',
    dom: 'el domingo',
  };
  const cuando = DIAS[norm(String(top.due)).slice(0, 3)] || String(top.due).toLowerCase();
  const porque = top.from && top.from !== 'Vos' ? ` porque ${top.from} lo espera para ${cuando}` : '';
  return {
    texto:
      `Hoy tenés ${abiertas.length} ${abiertas.length === 1 ? 'pendiente' : 'pendientes'}. ` +
      `Te recomiendo empezar por ${top.title}${porque}. Primer paso: ${top.start}` +
      (otras.length ? ` Después siguen ${lista(otras)}${resto > 0 ? ` y ${resto} más` : ''}.` : '') +
      (eventos.length ? ` En tu agenda: ${evTxt(eventos)}.` : ''),
    items: abiertas.slice(0, 4),
  };
}

// arrancarFoco() arranca 10 minutos sobre la primera pendiente (sin tocar la isla: Chrome la lee de S.focus).
function arrancarFoco(id: string) {
  setS((s) => {
    const t = s.tasks.find((x) => x.id === id);
    if (t) t.moved = false;
    s.focus = { id, start: Date.now(), dur: 600000 };
  });
}

/* ---------- el cerebro: entiende la frase y arma la respuesta ---------- */
// responder() recibe lo que dijiste y devuelve { texto, items }.
export function responder(raw: string): RespuestaOrga {
  let t = norm(raw)
    .replace(/^(hey|ey|oye|hola|ok)[ ,]+(orga|orca|olga|organa|horga|orgaaa)\b[ ,.]*/, '')
    .replace(/[¿?¡!.,]/g, '')
    .trim();
  const nm = userName();
  const abiertas = openT();
  const top = abiertas[0];
  const ev = (d: number) => S().events.filter((e) => e.d === d && srcOn(e.src) && wsOk(e));
  const evTxt = (a: CalEvent[]) => lista(a.map((e) => `${e.title} a las ${e.t}`));

  if (!t) return { texto: `Decime, ${nm}. ¿Qué necesitás?`, items: [] };

  if (has(t, ['termine', 'listo', 'hice', 'hecha', 'hecho', 'marca', 'cierra', 'completa', 'ya esta'])) {
    const nombrada = abiertas.find((x) =>
      norm(x.title)
        .split(' ')
        .some((w) => w.length > 4 && t.includes(w)),
    );
    const tarea = nombrada || top;
    if (!tarea) return { texto: 'No tenés nada pendiente. Todo cerrado.', items: [] };
    done(tarea.id); // la misma función del botón ✓: tacha, cuenta y guarda
    const quedan = abiertas.length - 1;
    return {
      texto: `Listo, cerré ${tarea.title}. ${quedan ? `Te quedan ${quedan}.` : 'Ya no te queda nada. Descansá.'}`,
      items: [],
    };
  }

  if (has(t, ['empecemos', 'arranquemos', 'enfocame', 'enfoquemonos', 'modo foco', 'temporizador', '10 minutos', 'diez minutos', 'vamos con'])) {
    if (!top) return { texto: 'No hay nada para empezar. Todo cerrado.', items: [] };
    arrancarFoco(top.id);
    return { texto: `Dale. Diez minutos con ${top.title}. ${top.start}`, items: [top] };
  }

  const pideLista = has(t, ['pendiente', 'que tengo', 'cuales', 'que hago', 'que me toca', 'que hay hoy', 'mis tareas', 'no te entendi', 'no entendi', 'repeti', 'otra vez']);
  const pideConsejo = has(t, ['recomiend', 'sugier', 'consejo', 'por donde', 'en que empiez', 'con que empiez', 'cual empiezo']);
  if ((pideLista || pideConsejo) && !has(t, ['manana', 'semana'])) {
    if (!abiertas.length) return { texto: `Todo cerrado, ${nm}. No tenés nada pendiente.`, items: [] };
    if (pideConsejo && !pideLista) return { texto: `Te recomiendo empezar por ${top.title}. ${top.start}`, items: [top] };
    return resumenHoy(abiertas, ev(0), evTxt);
  }

  if (has(t, ['sigue', 'siguiente', 'ahora', 'primero', 'por donde', 'importante', 'prioridad'])) {
    if (!top) return { texto: 'No hay nada pendiente. Todo cerrado.', items: [] };
    return { texto: `Ahora toca ${top.title}. Son ${dur(top.min)}. ${top.start}`, items: [top] };
  }

  if (has(t, ['agenda', 'reunion', 'evento', 'calendario', 'clase', 'cita'])) {
    const cuando = has(t, ['manana']) ? 1 : 0;
    const a = ev(cuando);
    return {
      texto: a.length ? `${cuando ? 'Mañana' : 'Hoy'} tenés ${evTxt(a)}.` : `No tenés eventos ${cuando ? 'mañana' : 'hoy'}.`,
      items: [],
    };
  }

  if (has(t, ['manana'])) {
    const ts = vis().filter((x) => !x.done && x.day === 1);
    const a = ev(1);
    if (!ts.length && !a.length) return { texto: 'Mañana está libre. Por ahora no hay nada.', items: [] };
    const p1 = ts.length ? `Mañana vencen ${lista(ts.map((x) => x.title))}.` : '';
    const p2 = a.length ? ` Y en tu agenda: ${evTxt(a)}.` : '';
    return { texto: (p1 + p2).trim(), items: ts };
  }

  if (has(t, ['semana'])) {
    const n = vis().filter((x) => !x.done).length;
    const e = S().events.filter((x) => x.d > 0 && x.d < 7 && srcOn(x.src)).length;
    return { texto: `Esta semana tenés ${n} tareas pendientes y ${e} eventos en el calendario.`, items: [] };
  }

  if (has(t, ['mensaje', 'escribieron', 'escribio', 'whatsapp', 'slack', 'quien me'])) {
    const m = S().inbox.filter((x: InboxMsg) => srcOn(x.src)).slice(0, 3);
    if (!m.length) return { texto: 'No hay mensajes nuevos.', items: [] };
    return {
      texto: `Te escribieron ${lista(m.map((x) => `${x.from}: ${x.gist}`))}.`,
      items: [],
    };
  }

  if (has(t, ['avance', 'progreso', 'cuantas', 'cuanto llevo', 'como voy', 'hechas'])) {
    const hechas = vis().filter((x) => x.done).length;
    return {
      texto: `Llevás ${hechas} cerradas hoy y te faltan ${abiertas.length}. ${hechas ? 'Vas bien.' : 'Empezá por la primera.'}`,
      items: [],
    };
  }

  if (has(t, ['ayuda', 'que puedes', 'que podes', 'que sabes', 'como funciona'])) {
    return {
      texto:
        'Preguntame qué tenés hoy, qué sigue, qué hay mañana, tu agenda o tus mensajes. También decime "terminé" para cerrar una tarea o "empecemos" para enfocarte diez minutos.',
      items: [],
    };
  }

  if (has(t, ['hoy', 'tengo', 'hacer', 'tarea', 'dia', 'toca', 'que hay'])) {
    if (!abiertas.length) return { texto: `Todo cerrado, ${nm}. No tenés nada pendiente.`, items: [] };
    return resumenHoy(abiertas, ev(0), evTxt);
  }

  if (/^(hola|buenas|que onda|que tal|como estas|hey)\b/.test(t))
    return {
      texto: `¡Hola, ${nm}! ${abiertas.length ? `Tenés ${abiertas.length} pendientes hoy. ¿Querés que te diga por cuál empezar?` : 'Hoy no tenés nada pendiente.'}`,
      items: [],
    };
  if (/^(gracias|ok|va|dale|perfecto|genial|buenisimo|de una)\b/.test(t))
    return { texto: 'De nada. Aquí estoy cuando me necesités.', items: [] };
  if (/^(si|simon|va pues|sale)\b/.test(t) && top) return { texto: `Empezá por ${top.title}. ${top.start}`, items: [top] };

  return {
    texto: 'No te entendí bien. Probá con: qué tengo hoy, qué sigue, qué hay mañana, o terminé.',
    items: [],
    noEntendi: true,
  };
}

/* ---------- el cerebro principal: Claude, a través del servidor ---------- */
// ahoraIso() devuelve la fecha y hora local con zona horaria, ej. "2026-11-26T15:30:00-06:00 (Jueves 26)".
function ahoraIso() {
  const d = new Date();
  const off = -d.getTimezoneOffset();
  const dos = (n: number) => String(Math.floor(Math.abs(n))).padStart(2, '0');
  const zona = (off >= 0 ? '+' : '-') + dos(off / 60) + ':' + dos(off % 60);
  const iso = `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}:00${zona}`;
  return `${iso} (${dayStr()})`;
}

// fechaDeDia() convierte "días desde hoy" (0, 1, 2…) en una fecha AAAA-MM-DD.
function fechaDeDia(dias: number) {
  const d = new Date();
  d.setDate(d.getDate() + (+dias || 0));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// preguntarAClaude() manda la charla y tus datos al servidor y devuelve reply+actions, aviso, o null.
export async function preguntarAClaude(): Promise<PreguntarResult> {
  const historial = (S().chat || []).slice(-12).map((m) => ({
    role: m.who === 'yo' ? 'user' : 'assistant',
    content: m.text,
  }));
  const todas = S().tasks.filter((t) => srcOn(t.src));
  const hoy = openT();
  const tareas = [
    ...hoy,
    ...todas.filter((t) => !t.done && !hoy.includes(t)),
    ...todas.filter((t) => t.done),
  ]
    .slice(0, 80)
    .map((t) => ({
      id: t.id,
      titulo: t.title,
      workspace: t.ws || null,
      minutos: t.min,
      prioridad: t.prio,
      fecha: `${fechaDeDia(t.day)} (${t.due})`,
      hecha: !!t.done,
    }));
  const eventos = S()
    .events.filter((e) => e.d === 0 && srcOn(e.src))
    .map((e) => ({ titulo: e.title, hora: e.t }));
  const workspaces = S().workspaces.map((w) => ({ id: w.id, nombre: w.name }));

  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ORGA_ESPERA_MS);
  try {
    const res = await fetch(ORGA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ historial, tareas, eventos, workspaces, ahora: ahoraIso(), nombre: userName() }),
      signal: corte.signal,
    });
    const data = await res.json().catch(() => null);
    if (!data) return null;
    if (res.status === 413 || res.status === 429) return { aviso: data.error };
    if (!res.ok) {
      console.warn('Orga (servidor):', data.error || res.status);
      return null;
    }
    return { reply: String(data.reply || ''), actions: Array.isArray(data.actions) ? data.actions : [] };
  } catch (e) {
    const err = e as { name?: string };
    console.warn('Orga: sin servidor, uso el respaldo.', err && err.name);
    return null;
  } finally {
    clearTimeout(reloj);
  }
}

/* ---------- la boca: Orga habla ---------- */
// elegirVoz() busca una voz en español. Prefiere latinoamericano (es-MX, es-US, es-419) antes que España.
function elegirVoz() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  const vs = speechSynthesis.getVoices();
  const es = vs.filter((v) => /^es/i.test(v.lang));
  vozVoice = es.find((v) => /es[-_](MX|US|419|SV|AR|CO)/i.test(v.lang)) || es.find((v) => /^es/i.test(v.lang)) || null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  speechSynthesis.onvoiceschanged = elegirVoz;
  elegirVoz();
}

// hablar() dice el texto en voz alta y avisa cuando termina.
export function hablar(texto: string, alTerminar?: () => void) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    alTerminar?.();
    return;
  }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = vozVoice ? vozVoice.lang : 'es-MX';
  if (vozVoice) u.voice = vozVoice;
  u.rate = 1.03;
  u.pitch = 1;
  u.onend = u.onerror = () => alTerminar?.();
  speechSynthesis.speak(u);
}

/* ---------- el oído: Orga escucha ---------- */
// oir() activa el micrófono. Llama a parcial() mientras hablás y a final() cuando terminás la frase.
export function oir({ parcial, final, fin, error }: OirCbs) {
  const SR = srCtor();
  if (!SR) {
    error?.('no-soporte');
    return;
  }
  detener();
  rec = new SR();
  rec.lang = 'es-MX';
  rec.interimResults = true;
  rec.continuous = false;
  let dicho = '';
  let ultimo = '';
  let pausa: ReturnType<typeof setTimeout> | null = null;
  const cortar = () => {
    try {
      rec && rec.stop();
    } catch {
      /* el reconocedor ya estaba apagado */
    }
  };
  rec.onresult = (ev) => {
    let tmp = '';
    dicho = '';
    for (let i = 0; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) dicho += r[0].transcript + ' ';
      else tmp += r[0].transcript;
    }
    ultimo = (dicho + tmp).trim();
    parcial?.(ultimo);
    if (pausa) clearTimeout(pausa);
    pausa = setTimeout(cortar, 1200);
  };
  rec.onspeechend = cortar;
  rec.onerror = (ev) => {
    if (pausa) clearTimeout(pausa);
    error?.(ev.error);
  };
  rec.onend = () => {
    if (pausa) clearTimeout(pausa);
    rec = null;
    const txt = dicho.trim() || ultimo;
    txt ? final?.(txt) : fin?.();
  };
  try {
    rec.start();
  } catch {
    error?.('no-iniciado');
  }
}

// detener() apaga el micrófono.
export function detener() {
  if (rec) {
    rec.onend = null;
    try {
      rec.abort();
    } catch {
      /* ya estaba cortado */
    }
    rec = null;
  }
}

// Mensajes de error del micrófono, entendibles.
export const ERR: Record<string, string> = {
  'not-allowed': 'Permití el micrófono en el navegador (el candado de la barra de arriba) y probá otra vez.',
  'service-not-allowed': 'El navegador no deja usar el micrófono acá. Probá en Chrome o Safari desde la web publicada.',
  'no-speech': 'No te escuché. Tocá el micrófono y hablá.',
  network: 'El navegador no pudo conectarse al servicio de voz. Revisá tu internet y probá otra vez.',
  aborted: 'Se cortó el micrófono. Probá otra vez.',
  'audio-capture': 'No encuentro un micrófono conectado.',
  'no-soporte': 'Este navegador no escucha voz (Firefox). Usá Chrome, Edge o Safari, o escribí.',
};

// Voz: el chat solo usa estas piezas.
export const Voz = {
  get soporta() {
    return !!srCtor();
  },
  oir,
  detener,
  hablar,
  responder,
  preguntarAClaude,
  ERR,
};
