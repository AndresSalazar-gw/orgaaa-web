// @vitest-environment node
/* Pruebas de "Orga inteligente": procesar lo que entra por WhatsApp con IA (simulada) y crear tareas.
   Usan un repositorio en memoria y un motor de IA falso: no tocan la base real ni OpenAI. */
import { describe, expect, it } from 'vitest';
import type { NewAiUsage, NewTask, NewTaskEvent } from '@/server/db/schema';
import { costoUsd } from '@/server/ia/config';
import { FallaIA, type MotorIA, type Organizado, type PedidoOrganizar, type TareaIA } from '@/server/ia/motor';
import { armarSistema, calendario, type ContextoIA } from '@/server/ia/prompt';
import { procesarConIA, type CierreEntrante, type Deps, type EntranteIA, type IaRepo } from '@/server/ia/servicio';
import { instanteEn } from '@/server/tareas/fechas';
import { DescargaError, tipoDeMensaje } from '@/server/whatsapp/adjuntos';
import { descargarDeTwilio } from '@/server/whatsapp/medios';

// Domingo 13 de diciembre de 2026, 10:00 en El Salvador (16:00 UTC).
const AHORA = new Date('2026-12-13T16:00:00Z');
const TRABAJO = '11111111-1111-4111-8111-111111111111';
const PERSONAL = '22222222-2222-4222-8222-222222222222';
const CTX: ContextoIA = {
  tz: 'America/El_Salvador',
  workspaces: [
    { id: TRABAJO, name: 'Trabajo', type: 'Trabajo', description: 'mi trabajo, artes y reels para clientes', ejemplos: ['Hacer prototipos de la app de turismo'] },
    { id: PERSONAL, name: 'Personal', type: 'Personal', description: null, ejemplos: [] },
  ],
  tareas: [
    { title: 'Hacer prototipos de la app de turismo', ws: TRABAJO },
    { title: 'Llamar al dentista', ws: null },
  ],
  correcciones: [],
};

/* ---------- repositorio en memoria ---------- */
type Fila = EntranteIA & { aiStatus: string | null; aiAt: Date | null; taskId: string | null; status: string; cierre?: CierreEntrante };

function repoEnMemoria(ctx: ContextoIA = CTX) {
  const mensajes = new Map<string, Fila>();
  const tareas: NewTask[] = [];
  const eventos: NewTaskEvent[] = [];
  const usos: NewAiUsage[] = [];
  let procesadosHoy = 0;
  const repo: IaRepo = {
    async reclamar(id, ahora, trabadoAntesDe) {
      const m = mensajes.get(id);
      if (!m) return null;
      const libre = m.aiStatus === 'pending' || (m.aiStatus === 'processing' && m.aiAt! < trabadoAntesDe);
      if (!libre) return null;
      m.aiStatus = 'processing';
      m.aiAt = ahora;
      return { id: m.id, userId: m.userId, body: m.body, fromName: m.fromName, raw: m.raw };
    },
    async contexto() {
      return ctx;
    },
    async procesadosHoy() {
      return procesadosHoy;
    },
    async registrarUso(f) {
      usos.push(f);
    },
    async yaTieneTarea(id) {
      return !!mensajes.get(id)?.taskId;
    },
    async cerrar(id, c, ahora) {
      Object.assign(mensajes.get(id)!, { aiStatus: c.aiStatus, aiAt: ahora, cierre: c });
    },
    async guardarTareas(id, _userId, nuevas, evs, c, ahora) {
      for (const t of nuevas) if (!tareas.some((x) => x.id === t.id)) tareas.push(t);
      for (const e of evs) if (!eventos.some((x) => x.id === e.id)) eventos.push(e);
      const m = mensajes.get(id)!;
      Object.assign(m, { aiStatus: c.aiStatus, aiAt: ahora, cierre: c, status: 'converted', taskId: m.taskId ?? nuevas[0].id });
    },
  };
  const agregar = (id: string, body: string, raw: Record<string, string> = {}) =>
    mensajes.set(id, { id, userId: 'user_1', body, fromName: 'Sofía', raw, aiStatus: 'pending', aiAt: null, taskId: null, status: 'new' });
  return { repo, mensajes, tareas, eventos, usos, agregar, setProcesadosHoy: (n: number) => (procesadosHoy = n) };
}

/* ---------- motor de IA simulado ---------- */
const tarea = (x: Partial<TareaIA>): TareaIA => ({
  titulo: 'Hacer algo',
  primer_paso: 'Abrir el archivo',
  workspace: null,
  fecha: null,
  hora: null,
  fecha_texto: null,
  prioridad: 2,
  minutos: 20,
  confianza: 0.9,
  falta: [],
  ...x,
});

function motorFalso(resp: Organizado | Error, transcripcion = 'Acordate de mandar los prototipos a Diego antes del viernes') {
  const pedidos: PedidoOrganizar[] = [];
  const audios: Uint8Array[] = [];
  const motor: MotorIA = {
    async transcribir(audio) {
      audios.push(audio);
      return { texto: transcripcion, uso: { modelo: 'gpt-transcribe', segundos: 30 } };
    },
    async organizar(p) {
      pedidos.push(p);
      if (resp instanceof Error) throw resp;
      return { resultado: resp, uso: { modelo: 'gpt-6-luna', entrada: 1000, salida: 200 } };
    },
  };
  return { motor, pedidos, audios };
}

const bajar = async () => new Uint8Array([1, 2, 3]);
const deps = (repo: IaRepo, motor: MotorIA | null, extra: Partial<Deps> = {}): Deps => ({ repo, motor, descargar: bajar, limiteDiario: 100, ...extra });
const AUDIO = { NumMedia: '1', MediaUrl0: 'https://api.twilio.com/2010-04-01/Accounts/AC1/Messages/MM1/Media/ME1', MediaContentType0: 'audio/ogg', AccountSid: 'AC1' };
const FOTO = { NumMedia: '1', MediaUrl0: 'https://api.twilio.com/2010-04-01/Accounts/AC1/Messages/MM1/Media/ME2', MediaContentType0: 'image/jpeg', AccountSid: 'AC1' };
const STICKER = { NumMedia: '1', MediaUrl0: 'https://api.twilio.com/x', MediaContentType0: 'image/webp', AccountSid: 'AC1' };

describe('procesarConIA', () => {
  it('audio: lo descarga, lo transcribe, guarda la transcripción y crea la tarea', async () => {
    const m = repoEnMemoria();
    m.agregar('m1', '', AUDIO);
    const ia = motorFalso({ descripcion: '', tareas: [tarea({ titulo: 'Mandar los prototipos de turismo a Diego', workspace: 'w1', fecha: '2026-12-17', fecha_texto: 'antes del viernes' })] });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm1', AHORA)).toBe('done');
    expect(ia.audios).toHaveLength(1);
    expect(ia.pedidos[0].mensaje).toContain('Nota de voz (transcripción)');
    expect(ia.pedidos[0].mensaje).toContain('prototipos a Diego');
    const msg = m.mensajes.get('m1')!;
    expect(msg.cierre?.transcript).toContain('prototipos a Diego');
    expect(msg.cierre?.gist).toContain('prototipos a Diego');
    expect(msg.status).toBe('converted');
    expect(msg.taskId).toBe(m.tareas[0].id);
    expect(m.tareas[0]).toMatchObject({ workspaceId: TRABAJO, source: 'wa', aiCreated: true, inboundMessageId: 'm1', needsReview: false });
    // Se anotó el costo de las dos llamadas.
    expect(m.usos.map((u) => u.kind)).toEqual(['transcribir', 'organizar']);
    expect(Number(m.usos[0].costUsd)).toBeCloseTo(0.00225, 6);
  });

  it('foto: va a la IA como imagen y la descripción queda guardada', async () => {
    const m = repoEnMemoria();
    m.agregar('m2', 'mirá esto', FOTO);
    const ia = motorFalso({ descripcion: 'Pizarra con pendientes: pagar el recibo de luz.', tareas: [tarea({ titulo: 'Pagar el recibo de luz' })] });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm2', AHORA)).toBe('done');
    expect(ia.audios).toHaveLength(0);
    expect(ia.pedidos[0].imagenes).toEqual([{ datos: new Uint8Array([1, 2, 3]), tipo: 'image/jpeg' }]);
    expect(m.mensajes.get('m2')!.cierre?.transcript).toBe('Pizarra con pendientes: pagar el recibo de luz.');
    expect(m.tareas[0].title).toBe('Pagar el recibo de luz');
  });

  it('texto con varias tareas: crea una por cada una, cada una con su evento created (whatsapp, ia)', async () => {
    const m = repoEnMemoria();
    m.agregar('m3', 'mandale los prototipos a Diego y comprá leche y pagá la luz');
    const ia = motorFalso({
      descripcion: '',
      tareas: [tarea({ titulo: 'Mandar prototipos a Diego', workspace: 'w1' }), tarea({ titulo: 'Comprar leche', workspace: 'w2' }), tarea({ titulo: 'Pagar la luz' })],
    });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm3', AHORA)).toBe('done');
    expect(m.tareas.map((t) => t.title)).toEqual(['Mandar prototipos a Diego', 'Comprar leche', 'Pagar la luz']);
    expect(m.tareas.map((t) => t.workspaceId)).toEqual([TRABAJO, PERSONAL, null]);
    expect(new Set(m.tareas.map((t) => t.id)).size).toBe(3);
    expect(m.eventos).toHaveLength(3);
    expect(m.eventos[0]).toMatchObject({ type: 'created', meta: { origen: 'whatsapp', por: 'ia', inboundId: 'm3' } });
    // Sin fecha mencionada → para hoy.
    expect(m.tareas.every((t) => t.plannedFor === '2026-12-13')).toBe(true);
  });

  it('el contexto (workspaces y tareas abiertas) va en el pedido', async () => {
    const m = repoEnMemoria();
    m.agregar('m4', 'avanzá los prototipos');
    const ia = motorFalso({ descripcion: '', tareas: [tarea({})] });
    await procesarConIA(deps(m.repo, ia.motor), 'm4', AHORA);
    expect(ia.pedidos[0].sistema).toContain('w1: Trabajo (Trabajo) — mi trabajo, artes y reels para clientes');
    expect(ia.pedidos[0].sistema).toContain('ejemplos: «Hacer prototipos de la app de turismo»');
    expect(ia.pedidos[0].sistema).toContain('Tareas abiertas sin workspace:\n- Llamar al dentista');
    expect(ia.pedidos[0].sistema).toContain('hoy domingo 2026-12-13');
  });

  it('sin nada accionable (saludo): no crea tareas y queda para "→ tarea" a mano', async () => {
    const m = repoEnMemoria();
    m.agregar('m5', 'holaaa 👋');
    const ia = motorFalso({ descripcion: '', tareas: [] });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm5', AHORA)).toBe('no_action');
    expect(m.tareas).toHaveLength(0);
    expect(m.mensajes.get('m5')!.taskId).toBeNull();
  });

  it('un sticker solo no llega a la IA', async () => {
    const m = repoEnMemoria();
    m.agregar('m6', '', STICKER);
    const ia = motorFalso({ descripcion: '', tareas: [tarea({})] });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm6', AHORA)).toBe('no_action');
    expect(ia.pedidos).toHaveLength(0);
  });

  it('un PDF solo no se sabe leer: queda con "→ tarea" a mano', async () => {
    const m = repoEnMemoria();
    m.agregar('m6b', '', { NumMedia: '1', MediaUrl0: 'https://api.twilio.com/x', MediaContentType0: 'application/pdf' });
    expect(await procesarConIA(deps(m.repo, motorFalso({ descripcion: '', tareas: [] }).motor), 'm6b', AHORA)).toBe('failed');
  });

  it('fecha relativa futura: planned_for y fecha límite = ese día; la hora se guarda en la zona de la persona', async () => {
    const m = repoEnMemoria();
    m.agregar('m7', 'el viernes a las 3 entrego el informe');
    const ia = motorFalso({ descripcion: '', tareas: [tarea({ titulo: 'Entregar el informe', fecha: '2026-12-18', hora: '15:00', fecha_texto: 'el viernes a las 3' })] });
    await procesarConIA(deps(m.repo, ia.motor), 'm7', AHORA);
    expect(m.tareas[0].plannedFor).toBe('2026-12-18');
    expect(m.tareas[0].dueAt).toEqual(new Date('2026-12-18T21:00:00Z'));
    expect(m.tareas[0].dueNote).toBe('el viernes a las 3');
  });

  it('fecha pasada o inventada: se ignora y la tarea queda para hoy', async () => {
    const m = repoEnMemoria();
    m.agregar('m8', 'algo');
    const ia = motorFalso({ descripcion: '', tareas: [tarea({ fecha: '2026-12-01' }), tarea({ fecha: 'el viernes' })] });
    await procesarConIA(deps(m.repo, ia.motor), 'm8', AHORA);
    expect(m.tareas.map((t) => [t.plannedFor, t.dueAt])).toEqual([
      ['2026-12-13', null],
      ['2026-12-13', null],
    ]);
  });

  it('baja confianza o falta algo → "Por revisar"', async () => {
    const m = repoEnMemoria();
    m.agregar('m9', 'lo de mañana');
    const ia = motorFalso({ descripcion: '', tareas: [tarea({ confianza: 0.3 }), tarea({ confianza: 0.95, falta: ['fecha'] }), tarea({ confianza: 0.95 })] });
    await procesarConIA(deps(m.repo, ia.motor), 'm9', AHORA);
    expect(m.tareas.map((t) => t.needsReview)).toEqual([true, true, false]);
    expect(m.tareas[1].reviewMissing).toEqual(['fecha']);
  });

  it('sin workspaces: nunca pide workspace ni inventa uno', async () => {
    const m = repoEnMemoria({ ...CTX, workspaces: [] });
    m.agregar('m10', 'algo');
    const ia = motorFalso({ descripcion: '', tareas: [tarea({ workspace: 'w1', falta: ['workspace'] })] });
    await procesarConIA(deps(m.repo, ia.motor), 'm10', AHORA);
    expect(m.tareas[0]).toMatchObject({ workspaceId: null, needsReview: false, reviewMissing: [] });
    expect(ia.pedidos[0].sistema).toContain('no tiene workspaces');
  });

  it('números fuera de rango y títulos vacíos se corrigen', async () => {
    const m = repoEnMemoria();
    m.agregar('m11', 'algo');
    const ia = motorFalso({ descripcion: '', tareas: [tarea({ titulo: '   ' }), tarea({ prioridad: 9, minutos: 5000, confianza: 7 })] });
    await procesarConIA(deps(m.repo, ia.motor), 'm11', AHORA);
    expect(m.tareas).toHaveLength(1);
    expect(m.tareas[0]).toMatchObject({ priority: 3, estimateMin: 240, aiConfidence: 1 });
  });

  it('falla de OpenAI → "failed": nada se crea y queda "→ tarea" a mano', async () => {
    const m = repoEnMemoria();
    m.agregar('m12', 'mandá el informe');
    const ia = motorFalso(new Error('503 de OpenAI'));
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm12', AHORA)).toBe('failed');
    expect(m.tareas).toHaveLength(0);
    expect(m.mensajes.get('m12')!.cierre).toMatchObject({ aiStatus: 'failed', aiError: 'ia' });
  });

  it('si la IA responde mal igual se anota lo que costó', async () => {
    const m = repoEnMemoria();
    m.agregar('m13', 'algo');
    const ia = motorFalso(new FallaIA('formato', { modelo: 'gpt-6-luna', entrada: 100, salida: 10 }));
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm13', AHORA)).toBe('failed');
    expect(m.usos).toHaveLength(1);
    expect(m.usos[0].ok).toBe(false);
  });

  it('falla la descarga del audio → "failed" (descarga)', async () => {
    const m = repoEnMemoria();
    m.agregar('m14', '', AUDIO);
    const ia = motorFalso({ descripcion: '', tareas: [] });
    const r = await procesarConIA(
      deps(m.repo, ia.motor, {
        descargar: async () => {
          throw new DescargaError('Twilio rechazó la descarga', '401:20003');
        },
      }),
      'm14',
      AHORA,
    );
    expect(r).toBe('failed');
    expect(m.mensajes.get('m14')!.cierre?.aiError).toBe('descarga:401:20003');
  });

  it('límite diario alcanzado → "limited", sin llamar a la IA', async () => {
    const m = repoEnMemoria();
    m.agregar('m15', 'algo');
    m.setProcesadosHoy(100);
    const ia = motorFalso({ descripcion: '', tareas: [tarea({})] });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm15', AHORA)).toBe('limited');
    expect(ia.pedidos).toHaveLength(0);
  });

  it('IA apagada (ORGA_IA=off) → "off", sin llamar a nada', async () => {
    const m = repoEnMemoria();
    m.agregar('m16', 'algo');
    expect(await procesarConIA(deps(m.repo, null), 'm16', AHORA)).toBe('off');
  });

  it('el mismo mensaje no se procesa dos veces (reintento de Twilio)', async () => {
    const m = repoEnMemoria();
    m.agregar('m17', 'algo');
    const ia = motorFalso({ descripcion: '', tareas: [tarea({})] });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm17', AHORA)).toBe('done');
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm17', AHORA)).toBe('ya_tomado');
    expect(m.tareas).toHaveLength(1);
  });

  it('si mientras leía lo pasaste a tarea a mano, no se duplica', async () => {
    const m = repoEnMemoria();
    m.agregar('m18', 'algo');
    m.mensajes.get('m18')!.taskId = 'manual';
    const ia = motorFalso({ descripcion: '', tareas: [tarea({})] });
    expect(await procesarConIA(deps(m.repo, ia.motor), 'm18', AHORA)).toBe('done');
    expect(m.tareas).toHaveLength(0);
  });
});

describe('ayudas', () => {
  it('tipoDeMensaje distingue texto, audio, foto y otros', () => {
    expect(tipoDeMensaje({})).toBe('text');
    expect(tipoDeMensaje(AUDIO)).toBe('audio');
    expect(tipoDeMensaje(FOTO)).toBe('image');
    expect(tipoDeMensaje({ NumMedia: '1', MediaUrl0: 'x', MediaContentType0: 'application/pdf' })).toBe('other');
  });

  it('costoUsd usa los precios de la config', () => {
    expect(costoUsd({ modelo: 'gpt-6-luna', entrada: 1_000_000, salida: 1_000_000 })).toBeCloseTo(0.6, 6);
    expect(costoUsd({ modelo: 'gpt-transcribe', segundos: 60 })).toBeCloseTo(0.0045, 6);
    expect(costoUsd({ modelo: 'desconocido', entrada: 5 })).toBe(0);
  });

  it('instanteEn convierte la hora local de El Salvador a UTC', () => {
    expect(instanteEn('2026-12-18', '15:00', 'America/El_Salvador').toISOString()).toBe('2026-12-18T21:00:00.000Z');
  });

  it('el calendario nombra bien los días', () => {
    const c = calendario('2026-12-13', 7);
    expect(c).toContain('- hoy domingo 2026-12-13');
    expect(c).toContain('- mañana lunes 2026-12-14');
    expect(c).toContain('- viernes 2026-12-18');
  });

  it('armarSistema no incluye UUIDs (el modelo usa claves cortas)', () => {
    expect(armarSistema(CTX, '2026-12-13')).not.toContain(TRABAJO);
  });

  it('la descarga solo acepta URLs de api.twilio.com', async () => {
    const bajarTw = descargarDeTwilio('token');
    await expect(bajarTw({ url: 'https://evil.example.com/a.ogg', tipo: 'audio/ogg' }, { AccountSid: 'AC1' })).rejects.toThrow(DescargaError);
    await expect(bajarTw({ url: 'http://api.twilio.com/a', tipo: 'audio/ogg' }, { AccountSid: 'AC1' })).rejects.toThrow(DescargaError);
  });

  it('si Twilio rechaza la descarga, el error lleva el estado HTTP y el código de Twilio', async () => {
    const bajarTw = descargarDeTwilio('token');
    const medio = { url: 'https://api.twilio.com/2010-04-01/Accounts/AC1/Messages/MM1/Media/ME1', tipo: 'audio/ogg' };
    const original = globalThis.fetch;
    const codigoDe = async () => {
      try {
        await bajarTw(medio, { AccountSid: 'AC1' });
      } catch (e) {
        return (e as DescargaError).codigo;
      }
    };
    try {
      const xml = "<?xml version='1.0'?><TwilioResponse><RestException><Code>20003</Code><Message>x</Message></RestException></TwilioResponse>";
      globalThis.fetch = async () => new Response(xml, { status: 401 });
      expect(await codigoDe()).toBe('401:20003');
      globalThis.fetch = async () => new Response('{"code": 20404, "message": "x"}', { status: 404 });
      expect(await codigoDe()).toBe('404:20404');
      globalThis.fetch = async () => new Response('sin código', { status: 500 });
      expect(await codigoDe()).toBe('500');
      globalThis.fetch = async () => {
        throw new DOMException('t', 'TimeoutError');
      };
      expect(await codigoDe()).toBe('timeout');
      globalThis.fetch = async () => {
        throw new TypeError('fetch failed');
      };
      expect(await codigoDe()).toBe('red');
      globalThis.fetch = async () => new Response(new Uint8Array(0), { status: 200 });
      expect(await codigoDe()).toBe('vacio');
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe('"Orga está leyendo…"', () => {
  const base = { aiStatus: 'processing', aiAt: AHORA, receivedAt: AHORA, taskId: null };
  it('se muestra mientras procesa y vuelve a "→ tarea" si quedó trabado', async () => {
    const { leyendo } = await import('@/server/ia/estado');
    expect(leyendo(base, AHORA)).toBe(true);
    expect(leyendo({ ...base, aiStatus: 'pending', aiAt: null }, AHORA)).toBe(true);
    expect(leyendo(base, new Date(AHORA.getTime() + 6 * 60_000))).toBe(false);
    expect(leyendo({ ...base, aiStatus: 'failed' }, AHORA)).toBe(false);
    expect(leyendo({ ...base, taskId: 'x' }, AHORA)).toBe(false);
    expect(leyendo({ ...base, aiStatus: null }, AHORA)).toBe(false);
  });
});

describe('Orga aprende de la persona (prompt)', () => {
  const ws = (n: number) => ({
    id: `00000000-0000-4000-8000-00000000000${n}`,
    name: `Espacio ${n}`,
    type: 'Proyecto',
    description: 'una descripción mediana de lo que va en este espacio de trabajo',
    ejemplos: Array.from({ length: 9 }, (_, i) => `Tarea de ejemplo número ${i} con un título bastante largo para recortar`),
  });

  it('cada workspace va con tipo, descripción y hasta 5 ejemplos', () => {
    const p = armarSistema({ ...CTX, workspaces: [ws(1)] }, '2026-12-13');
    expect(p).toContain('w1: Espacio 1 (Proyecto) — una descripción mediana');
    expect(p.match(/Tarea de ejemplo número/g)).toHaveLength(5);
  });

  it('las correcciones van como ejemplos (hasta 10), con claves cortas y sin workspaces archivados', () => {
    const correcciones = [
      { titulo: 'Pagar la luz', de: TRABAJO, a: PERSONAL },
      { titulo: 'Comprar leche', de: TRABAJO, a: null },
      { titulo: 'Algo de un workspace que ya no existe', de: TRABAJO, a: '99999999-9999-4999-8999-999999999999' },
      ...Array.from({ length: 15 }, (_, i) => ({ titulo: `Otra ${i}`, de: null, a: TRABAJO })),
    ];
    const p = armarSistema({ ...CTX, correcciones }, '2026-12-13');
    expect(p).toContain('Correcciones recientes de la persona');
    expect(p).toContain('- «Pagar la luz» → w2 (Orga o la persona lo tenía en w1)');
    expect(p).toContain('- «Comprar leche» → ninguno (Orga o la persona lo tenía en w1)');
    expect(p).not.toContain('ya no existe');
    expect(p.match(/^- «.*» → /gm)).toHaveLength(10);
    expect(p).not.toContain(TRABAJO);
  });

  it('sin correcciones no aparece la sección', () => {
    expect(armarSistema(CTX, '2026-12-13')).not.toContain('Correcciones recientes');
  });

  it('el prompt sigue corto con 6 workspaces llenos y 10 correcciones (costo bajo)', () => {
    const correcciones = Array.from({ length: 30 }, (_, i) => ({ titulo: `Corrección con un título largo número ${i} para medir`, de: null, a: ws(1).id }));
    const tareas = Array.from({ length: 30 }, (_, i) => ({ title: `Suelta ${i} con un título más o menos largo`, ws: null }));
    const p = armarSistema({ tz: CTX.tz, workspaces: [1, 2, 3, 4, 5, 6].map(ws), tareas, correcciones }, '2026-12-13');
    // ~4 caracteres por token: menos de ~1.700 tokens de entrada → menos de $0.0002 por mensaje con gpt-6-luna.
    expect(p.length).toBeLessThan(6800);
  });
});
