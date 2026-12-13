/* =========================================================
   ORGAAA · SINCRONIZACIÓN CON LA BASE (solo con cuenta real)
   1) Cada cambio del estado se compara con el anterior (diff.ts) → operaciones.
   2) Las operaciones van a una COLA guardada en localStorage: si se cae la red o se recarga la
      página, no se pierde nada. La pantalla ya cambió (actualización optimista).
   3) La cola se manda en lotes a POST /api/cambios. Si falla, reintenta con espera creciente
      (2 s → 5 s → 12 s… hasta 60 s), y también al volver la red o la pestaña.
   4) GET /api/estado se relee al entrar, al volver a la pestaña y cada 30 s: así lo que hiciste
      en el celular aparece en la compu. Lo que sigue en la cola gana hasta que se confirma.
   En demo (sin usuario de Clerk) nada de esto corre: nunca se llama al servidor.
   ========================================================= */
import { nuevoUuid, MAX_OPS_POR_PEDIDO, type EstadoApi, type Op, type ResultadoOp } from '@/server/tareas/contrato';
import { hoyEn } from '@/server/tareas/fechas';
import { estadoVacio, mezclar, pendientesDe } from './cuenta';
import { diffEstados } from './diff';
import { claveCache, claveCola, cuentaActiva, setCuentaActiva, setZonaCuenta, zonaCuenta } from './modo';
import { loadS, replaceS, S, setS, subscribeS } from './store';
import type { AppState } from './types';
import { setUI } from './ui';

let cola: Op[] = [];
let colaDe: string | null = null; // de qué cuenta es la cola en memoria
let enVuelo = new Set<string>(); // opIds que se están mandando ahora
let enviando = false;
let espera = 0;
let timerEnvio: ReturnType<typeof setTimeout> | null = null;
let confirmados = 0; // sube cada vez que el servidor confirma un lote
let aplicando = false;
let anterior: AppState | null = null;
let entrando: Promise<void> | null = null;
let iniciado = false;

/* ---------- cola ---------- */
function leerCola(userId: string): Op[] {
  try {
    const c = JSON.parse(localStorage.getItem(claveCola(userId)) || '[]');
    return Array.isArray(c) ? c : [];
  } catch {
    return [];
  }
}
function guardarCola(): void {
  if (!colaDe) return;
  try {
    localStorage.setItem(claveCola(colaDe), JSON.stringify(cola));
  } catch {}
}

// encolar() suma operaciones. Perfil y reglas de un workspace se pisan (solo vale la última),
// salvo las que ya están viajando al servidor.
export function encolar(ops: Op[]): void {
  for (const op of ops) {
    if (op.tipo === 'perfil') cola = cola.filter((o) => o.tipo !== 'perfil' || enVuelo.has(o.opId));
    if (op.tipo === 'ws.reglas') cola = cola.filter((o) => !(o.tipo === 'ws.reglas' && o.id === op.id) || enVuelo.has(o.opId));
    cola.push(op);
  }
  guardarCola();
  programarEnvio(0);
}

// aplicar() cambia el estado SIN generar operaciones (lo que viene del servidor no se reenvía).
function aplicar(fn: () => void): void {
  aplicando = true;
  try {
    fn();
  } finally {
    aplicando = false;
    anterior = S();
  }
}

// alCambiar() corre después de cada setS/replaceS.
function alCambiar(): void {
  const s = S();
  const antes = anterior;
  anterior = s;
  if (!cuentaActiva() || aplicando || !antes || antes === s) return;
  const ops = diffEstados(antes, s, { ahora: Date.now(), hoy: hoyEn(zonaCuenta()), nuevoId: nuevoUuid });
  if (ops.length) encolar(ops);
}

/* ---------- enviar ---------- */
function programarEnvio(ms: number): void {
  if (timerEnvio) clearTimeout(timerEnvio);
  timerEnvio = setTimeout(() => {
    timerEnvio = null;
    void enviar();
  }, ms);
}

function reintentarLuego(): void {
  espera = Math.min(60_000, espera ? Math.round(espera * 2.5) : 2_000);
  programarEnvio(espera);
}

// enviar() manda el próximo lote de la cola.
export async function enviar(): Promise<void> {
  const yo = cuentaActiva();
  if (!yo || yo !== colaDe || enviando || !cola.length) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return reintentarLuego();
  const lote = cola.slice(0, MAX_OPS_POR_PEDIDO);
  enviando = true;
  enVuelo = new Set(lote.map((o) => o.opId));
  let status = 0;
  let data: { resultados?: ResultadoOp[] } | null = null;
  try {
    const r = await fetch('/api/cambios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ops: lote }),
      cache: 'no-store',
    });
    status = r.status;
    data = await r.json().catch(() => null);
  } catch {}
  enviando = false;
  enVuelo = new Set();
  if (cuentaActiva() !== yo) return; // cambió de cuenta mientras tanto: la cola quedó guardada en la suya

  if (status === 200 && Array.isArray(data?.resultados)) {
    const listos = new Set(lote.map((o) => o.opId));
    cola = cola.filter((o) => !listos.has(o.opId));
    guardarCola();
    confirmados++;
    espera = 0;
    for (const r of data.resultados) if (r.existente) usarExistente(lote.find((o) => o.opId === r.opId), r.existente);
    if (cola.length) programarEnvio(0);
    return;
  }
  // Pedido mal armado: reintentar no lo arregla. Se descarta ese lote para no trabar la cola.
  if (status === 400) {
    const malos = new Set(lote.map((o) => o.opId));
    cola = cola.filter((o) => !malos.has(o.opId));
    guardarCola();
    if (cola.length) programarEnvio(0);
    return;
  }
  // 401: se cerró la sesión. La cola queda guardada para cuando vuelva a entrar.
  if (status === 401) return;
  // Sin red, 429 o error del servidor: otra vez más tarde.
  reintentarLuego();
}

// usarExistente(): "→ tarea" de un mensaje que otro dispositivo ya había convertido.
// Se saca la copia local y se usa la que ya estaba en la base.
function usarExistente(op: Op | undefined, existente: string): void {
  if (!op || op.tipo !== 'tarea.crear') return;
  const local = op.tarea.id;
  aplicar(() =>
    setS((d) => {
      d.tasks = d.tasks.filter((t) => t.id !== local);
      if (d.waTareas) for (const k in d.waTareas) if (d.waTareas[k] === local) d.waTareas[k] = existente;
    }),
  );
  setUI((u) => {
    u.inboxReal?.forEach((m) => {
      if (m.taskId === local) m.taskId = existente;
    });
  });
  void refrescar();
}

/* ---------- releer de la base ---------- */
async function pedirEstado(): Promise<{ status: number; data: EstadoApi | null }> {
  try {
    const r = await fetch('/api/estado', { cache: 'no-store' });
    return { status: r.status, data: (await r.json().catch(() => null)) as EstadoApi | null };
  } catch {
    return { status: 0, data: null };
  }
}

// limpiar() lo mismo que hace el arranque con la demo: nada de "leyendo…" ni focos vencidos.
function limpiar(s: AppState): AppState {
  const focoVencido = s.focus && s.focus.start + s.focus.dur - Date.now() <= 0;
  return {
    ...s,
    authed: true,
    focus: focoVencido ? null : s.focus,
    inbox: s.inbox.map((m) => (m.fresh || m.reading ? { ...m, fresh: false, reading: false } : m)),
  };
}

// refrescar() trae el estado de la base y lo mezcla con lo pendiente. Devuelve true si lo aplicó.
export async function refrescar(intentos = 2): Promise<boolean> {
  const yo = cuentaActiva();
  if (!yo) return false;
  const n = confirmados;
  const { status, data } = await pedirEstado();
  if (cuentaActiva() !== yo || status !== 200 || !data?.user) return false;
  // Si mientras tanto el servidor confirmó un lote, esta foto puede ser vieja: se pide otra.
  if (confirmados !== n) return intentos > 0 ? refrescar(intentos - 1) : false;
  setZonaCuenta(data.user.timezone);
  aplicar(() => replaceS(mezclar(S(), data, pendientesDe(cola))));
  return true;
}

/* ---------- entrar y salir de una cuenta ---------- */
function leerCache(userId: string): AppState | null {
  try {
    const c = JSON.parse(localStorage.getItem(claveCache(userId)) || 'null') as AppState | null;
    return c && c.v === 1 ? c : null;
  } catch {
    return null;
  }
}

// iniciar() engancha la sincronización una sola vez (escucha el store, la red y la pestaña).
function iniciar(): void {
  if (iniciado || typeof window === 'undefined') return;
  iniciado = true;
  anterior = S();
  subscribeS(alCambiar);
  const volver = () => {
    if (!cuentaActiva() || document.visibilityState === 'hidden') return;
    void refrescar();
    void enviar();
  };
  window.addEventListener('focus', volver);
  document.addEventListener('visibilitychange', volver);
  window.addEventListener('online', () => {
    espera = 0;
    void enviar();
  });
  setInterval(() => {
    if (cuentaActiva() && document.visibilityState !== 'hidden') void refrescar();
  }, 30_000);
}

// sincronizarSesion() pone la app en modo cuenta (userId) o demo (null).
// Al entrar: dibuja la copia local de esa cuenta al toque (o una cuenta vacía), y si no había
// copia espera al servidor hasta 4 s antes de devolver (para no mostrar una pantalla vacía).
export function sincronizarSesion(userId: string | null, onboardedClerk = false): Promise<void> {
  iniciar();
  const actual = cuentaActiva();
  if (userId === actual) return entrando ?? Promise.resolve();
  if (!userId) {
    // Salir: vuelve la demo guardada en este navegador. La cola de la cuenta queda guardada.
    setCuentaActiva(null);
    colaDe = null;
    cola = [];
    entrando = null;
    if (timerEnvio) clearTimeout(timerEnvio);
    aplicar(() => loadS());
    return Promise.resolve();
  }
  setCuentaActiva(userId);
  colaDe = userId;
  cola = leerCola(userId);
  espera = 0;
  const cache = leerCache(userId);
  aplicar(() => replaceS(limpiar(cache ?? estadoVacio(onboardedClerk))));
  const listo = refrescar().then(() => void enviar());
  entrando = cache ? Promise.resolve() : Promise.race([listo, new Promise<void>((r) => setTimeout(r, 4_000))]);
  const p = entrando;
  void p.then(() => {
    if (entrando === p) entrando = null;
  });
  return p;
}

// Para las pruebas: cuántas operaciones esperan en la cola.
export const colaPendiente = (): readonly Op[] => cola;
