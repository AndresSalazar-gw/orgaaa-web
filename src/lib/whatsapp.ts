/* =========================================================
   ORGAAA · WHATSAPP EN LA APP (navegador)
   Habla con /api/whatsapp/* y /api/inbox. Si no hay sesión (401) o falla la red, queda en
   modo demo y la app se ve exactamente como antes (S.inbox, el número de mentira, "Simular").
   WhatsApp es SOLO ENTRADA: Orga nunca contesta por WhatsApp; la salida es la app.
   ========================================================= */
import { useEffect } from 'react';
import { classify, uid } from '@/lib/core';
import { openTask } from '@/state/actions';
import { cuentaActiva } from '@/state/modo';
import { refrescar } from '@/state/sync';
import { S, setS, useS } from '@/state/store';
import type { InboxMsg } from '@/state/types';
import { setUI, toast, UI } from '@/state/ui';

export type CodigoWa = {
  codigo: string;
  venceEn: string;
  numero: string;
  enlace: string;
  union: { texto: string; enlace: string } | null;
};

type EstadoWa = { vinculado: boolean; ultimos4: string | null; pendiente: boolean };

// pedir() hace un fetch y devuelve { status, data } sin tirar errores (red caída = status 0).
async function pedir<T>(url: string, init?: RequestInit): Promise<{ status: number; data: T | null }> {
  try {
    const r = await fetch(url, { cache: 'no-store', ...init });
    const data = (await r.json().catch(() => null)) as T | null;
    return { status: r.status, data };
  } catch {
    return { status: 0, data: null };
  }
}

// cargarEstadoWa() averigua si hay WhatsApp real y si está vinculado. Devuelve el estado (o null en demo).
export async function cargarEstadoWa(): Promise<EstadoWa | null> {
  const { status, data } = await pedir<EstadoWa>('/api/whatsapp/estado');
  if (status !== 200 || !data) {
    setUI((u) => void (u.wa = { modo: 'demo', vinculado: false, ultimos4: null }));
    return null;
  }
  setUI((u) => void (u.wa = { modo: 'real', vinculado: data.vinculado, ultimos4: data.ultimos4 }));
  return data;
}

// pedirCodigoWa() pide un código ORGA-XXXX nuevo. Tira un Error con un mensaje claro si falla.
export async function pedirCodigoWa(): Promise<CodigoWa> {
  const { status, data } = await pedir<CodigoWa & { error?: string }>('/api/whatsapp/vincular', { method: 'POST' });
  if (status !== 200 || !data?.codigo) throw new Error(data?.error || 'No se pudo generar el código. Probá otra vez.');
  return data;
}

// horaLocal() muestra la hora como el resto de "Te escribieron" ("4:52 p. m."), o la fecha si no es de hoy.
function horaLocal(iso: string): string {
  const d = new Date(iso);
  const hoy = new Date();
  if (d.toDateString() === hoy.toDateString()) return d.toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' });
  return d.toLocaleDateString('es-SV', { day: 'numeric', month: 'short' });
}

type MensajeApi = {
  id: string;
  src: 'wa';
  from: string;
  chat: string;
  gist: string;
  recibidoEn: string;
  taskId?: string | null;
  leyendo?: boolean; // Orga lo está procesando con IA
};

let timerRapido: ReturnType<typeof setTimeout> | null = null;
let faltantesVistos = '';

// cargarInboxReal() trae los mensajes reales. En demo (sin sesión o error) deja inboxReal en null.
export async function cargarInboxReal(): Promise<void> {
  const { status, data } = await pedir<{ mensajes: MensajeApi[] }>('/api/inbox');
  if (status !== 200 || !data) {
    if (status === 401) setUI((u) => void (u.inboxReal = null));
    return; // ante un error de red se deja lo último que había
  }
  const tareas = S().waTareas || {};
  setUI((u) => {
    u.inboxReal = data.mensajes.map((m) => ({
      id: m.id,
      src: m.src,
      from: m.from,
      chat: m.chat,
      time: horaLocal(m.recibidoEn),
      gist: m.gist,
      // La base dice si ya salió una tarea de este mensaje (en cualquier dispositivo).
      taskId: m.taskId ?? tareas[m.id] ?? null,
      // "Orga está leyendo…" mientras la IA lo procesa.
      reading: !!m.leyendo,
    }));
  });
  // Orga creó tareas que este dispositivo todavía no tiene: se relee el estado ya (sin esperar 30 s).
  const tengo = new Set(S().tasks.map((t) => t.id));
  const faltan = data.mensajes.filter((m) => m.taskId && !tengo.has(m.taskId)).map((m) => m.taskId).join(',');
  if (faltan && faltan !== faltantesVistos && cuentaActiva()) void refrescar();
  faltantesVistos = faltan;
  // Mientras Orga lee algo, se mira seguido (cada 4 s) para mostrar la tarea apenas está.
  if (timerRapido) clearTimeout(timerRapido);
  timerRapido = data.mensajes.some((m) => m.leyendo) ? setTimeout(() => void cargarInboxReal(), 4_000) : null;
}

// useInboxReal() trae "Te escribieron" real mientras la pantalla está abierta (cada 20 s), solo con sesión.
export function useInboxReal(): void {
  const authed = useS((s) => s.authed);
  useEffect(() => {
    if (!authed) {
      setUI((u) => void (u.inboxReal = null));
      return;
    }
    void cargarInboxReal();
    const t = setInterval(() => void cargarInboxReal(), 20_000);
    return () => {
      clearInterval(t);
      if (timerRapido) clearTimeout(timerRapido);
      timerRapido = null;
    };
  }, [authed]);
}

// useEstadoWa() consulta una vez si hay WhatsApp real (para Conexiones), solo con sesión.
export function useEstadoWa(): void {
  const authed = useS((s) => s.authed);
  useEffect(() => {
    if (!authed) {
      setUI((u) => void (u.wa = { modo: 'demo', vinculado: false, ultimos4: null }));
      return;
    }
    void cargarEstadoWa();
  }, [authed]);
}

// mensajeATarea() pasa un mensaje real de WhatsApp a una tarea y la abre.
// Con cuenta real, la tarea se guarda en la base ligada al mensaje (inboundId): si el mensaje ya
// tenía tarea (de este u otro dispositivo), se abre esa en vez de duplicarla.
export function mensajeATarea(m: InboxMsg): void {
  const ya = m.taskId ?? S().waTareas?.[m.id];
  if (ya && S().tasks.some((t) => t.id === ya)) {
    openTask(ya);
    return;
  }
  if (m.taskId && cuentaActiva()) {
    // La creó otro dispositivo y todavía no llegó acá: se relee y se abre.
    void refrescar().then(() => {
      if (S().tasks.some((t) => t.id === m.taskId)) openTask(m.taskId!);
      else toast('Esa tarea ya está cerrada');
    });
    return;
  }
  const id = uid('t');
  const titulo = m.gist.length > 80 ? m.gist.slice(0, 79).trimEnd() + '…' : m.gist;
  setS((d) => {
    const c = classify(m.gist, m.from, m.chat, d);
    d.tasks.push({
      id,
      ws: c.ws,
      title: titulo,
      src: 'wa',
      from: m.from,
      chat: m.chat,
      due: 'Hoy',
      day: 0,
      prio: 2,
      ord: 50,
      min: 15,
      start: 'Leé el mensaje y decidí el primer paso.',
      ...(cuentaActiva() ? { inboundId: m.id } : {}),
    });
    d.waTareas = { ...(d.waTareas || {}), [m.id]: id };
  });
  // El mensaje en pantalla ya queda marcado con su tarea.
  setUI((u) => {
    const x = u.inboxReal?.find((y) => y.id === m.id);
    if (x) x.taskId = id;
  });
  toast('✳ Nueva tarea');
  openTask(id);
}

// esModoRealWa() para código fuera de React.
export const esModoRealWa = () => UI().wa.modo === 'real';
