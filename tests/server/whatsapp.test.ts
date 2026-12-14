// @vitest-environment node
/* Pruebas de WhatsApp de entrada: firma de Twilio, vinculación con código, dedupe y privacidad.
   Usan un repositorio en memoria: no tocan la base real. */
import { describe, expect, it } from 'vitest';
import type { InboundMessage, WhatsappLink } from '@/server/db/schema';
import { codigoEn, hashCodigo, VIGENCIA_CODIGO_MS } from '@/server/whatsapp/codigo';
import type { MensajeEntrante, PedidoWebhook } from '@/server/whatsapp/proveedor';
import { numeroE164 } from '@/server/whatsapp/proveedor';
import {
  CodigoRepetidoError,
  crearCodigoVinculo,
  estadoVinculo,
  procesarEntrante,
  type NuevoEntrante,
  type WhatsappRepo,
} from '@/server/whatsapp/servicio';
import { firmaTwilio, proveedorTwilio } from '@/server/whatsapp/twilio';

const SECRETO = 'secreto-de-prueba';
const TOKEN = 'token-de-prueba';
const URL_WEBHOOK = 'https://orga.example.com/api/whatsapp/twilio';
const AHORA = new Date('2026-12-08T15:00:00Z');

/* ---------- repositorio en memoria ---------- */
function repoEnMemoria() {
  const links: WhatsappLink[] = [];
  const entrantes: (NuevoEntrante & { id: string })[] = [];
  const repo: WhatsappRepo = {
    async buscarPorCodigo(hash) {
      return links.find((l) => l.verifyCodeHash === hash) ?? null;
    },
    async buscarVerificadoPorNumero(numero) {
      return links.find((l) => l.phoneE164 === numero && l.verifiedAt) ?? null;
    },
    async vincular(linkId, numero, ahora) {
      for (const l of links) if (l.phoneE164 === numero && l.id !== linkId) Object.assign(l, { phoneE164: null, verifiedAt: null });
      const l = links.find((x) => x.id === linkId)!;
      Object.assign(l, { phoneE164: numero, verifiedAt: ahora, verifyCodeHash: null, codeExpiresAt: null });
    },
    async guardarEntrante(d) {
      if (entrantes.some((e) => e.source === d.source && e.externalId === d.externalId)) return null;
      const id = 'm' + entrantes.length;
      entrantes.push({ ...d, id });
      return id;
    },
    async guardarCodigo(userId, hash, venceEn) {
      if (links.some((l) => l.verifyCodeHash === hash && l.userId !== userId)) throw new CodigoRepetidoError();
      const l = links.find((x) => x.userId === userId);
      if (l) Object.assign(l, { verifyCodeHash: hash, codeExpiresAt: venceEn });
      else
        links.push({
          id: 'link-' + userId,
          userId,
          phoneE164: null,
          verifyCodeHash: hash,
          codeExpiresAt: venceEn,
          attempts: 0,
          verifiedAt: null,
          createdAt: AHORA,
          updatedAt: AHORA,
        });
    },
    async leerVinculo(userId) {
      return links.find((l) => l.userId === userId) ?? null;
    },
    async listarEntrantes(userId) {
      return entrantes.filter((e) => e.userId === userId) as unknown as InboundMessage[];
    },
  };
  return { repo, links, entrantes };
}

// mensaje() arma un mensaje entrante de prueba.
function mensaje(texto: string, extra: Partial<MensajeEntrante> = {}): MensajeEntrante {
  return { proveedor: 'twilio', id: 'SM' + Math.random().toString(16).slice(2), desde: '+50370001234', nombre: 'Sofía', texto, medios: 0, recibidoEn: AHORA, crudo: {}, ...extra };
}

/* ---------- firma de Twilio ---------- */
describe('firma de Twilio', () => {
  const params = { From: 'whatsapp:+50370001234', Body: 'Hola Orga', MessageSid: 'SM123', NumMedia: '0' };
  const cuerpo = new URLSearchParams(params).toString();
  const pedido = (firma: string | null, extra: Partial<PedidoWebhook> = {}): PedidoWebhook => ({
    url: URL_WEBHOOK,
    encabezado: (n) => (n.toLowerCase() === 'x-twilio-signature' ? firma : null),
    cuerpo,
    ...extra,
  });
  const tw = proveedorTwilio(TOKEN);

  it('acepta una firma válida', () => {
    expect(tw.validarFirma(pedido(firmaTwilio(TOKEN, URL_WEBHOOK, params)))).toBe(true);
  });
  it('rechaza una firma hecha con otro token', () => {
    expect(tw.validarFirma(pedido(firmaTwilio('otro-token', URL_WEBHOOK, params)))).toBe(false);
  });
  it('rechaza si cambiaron el cuerpo', () => {
    const firma = firmaTwilio(TOKEN, URL_WEBHOOK, params);
    expect(tw.validarFirma(pedido(firma, { cuerpo: cuerpo.replace('Hola', 'Chau') }))).toBe(false);
  });
  it('rechaza si la URL no es la firmada', () => {
    const firma = firmaTwilio(TOKEN, URL_WEBHOOK, params);
    expect(tw.validarFirma(pedido(firma, { url: URL_WEBHOOK + '?x=1' }))).toBe(false);
  });
  it('rechaza si no hay firma', () => {
    expect(tw.validarFirma(pedido(null))).toBe(false);
  });
  it('lee el mensaje: número limpio, texto y MessageSid', () => {
    const [m] = tw.leerMensajes(pedido(null), AHORA);
    expect(m).toMatchObject({ id: 'SM123', desde: '+50370001234', texto: 'Hola Orga', medios: 0 });
  });
  it('la respuesta es TwiML vacío (Orga no contesta por WhatsApp)', () => {
    expect(tw.respuestaVacia().cuerpo).toMatch(/<Response\/>$/);
  });
});

/* ---------- código ---------- */
describe('código ORGA-XXXX', () => {
  it('se encuentra en el texto aunque venga en minúsculas o con espacio', () => {
    expect(codigoEn('hola! mi código es orga-7kqm')).toBe('ORGA-7KQM');
    expect(codigoEn('ORGA 7KQM')).toBe('ORGA-7KQM');
    expect(codigoEn('organizame el día')).toBeNull();
  });
  it('el número se normaliza a +E164', () => {
    expect(numeroE164('whatsapp:+503 7000-1234')).toBe('+50370001234');
    expect(numeroE164('hola')).toBeNull();
  });
});

/* ---------- vinculación y mensajes ---------- */
describe('procesarEntrante', () => {
  it('ignora el "join …" del sandbox', async () => {
    const { repo, entrantes } = repoEnMemoria();
    expect(await procesarEntrante(repo, mensaje('join orange-tiger'), SECRETO, AHORA)).toBe('ignorado_union');
    expect(entrantes).toHaveLength(0);
  });

  it('vincula el número con un código correcto y después guarda sus mensajes', async () => {
    const { repo, links, entrantes } = repoEnMemoria();
    const { codigo } = await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    expect(codigo).toBe('ORGA-7KQM');
    expect(await procesarEntrante(repo, mensaje('ORGA-7KQM'), SECRETO, AHORA)).toBe('vinculado');
    expect(links[0]).toMatchObject({ userId: 'user_1', phoneE164: '+50370001234', verifyCodeHash: null });
    expect(entrantes).toHaveLength(0); // el código no se guarda como mensaje
    expect(await procesarEntrante(repo, mensaje('Mañana entrego el ensayo'), SECRETO, AHORA)).toBe('guardado');
    expect(entrantes[0]).toMatchObject({ userId: 'user_1', externalId: expect.any(String), gist: 'Mañana entrego el ensayo' });
  });

  it('el código guardado en la base es un hash, no el código', async () => {
    const { repo, links } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    expect(links[0].verifyCodeHash).toBe(hashCodigo('ORGA-7KQM', SECRETO));
    expect(links[0].verifyCodeHash).not.toContain('7KQM');
  });

  it('no vincula con un código vencido', async () => {
    const { repo, links } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    const tarde = new Date(AHORA.getTime() + VIGENCIA_CODIGO_MS + 1000);
    expect(await procesarEntrante(repo, mensaje('ORGA-7KQM'), SECRETO, tarde)).toBe('codigo_vencido');
    expect(links[0].phoneE164).toBeNull();
  });

  it('un código ya usado no sirve otra vez', async () => {
    const { repo } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    expect(await procesarEntrante(repo, mensaje('ORGA-7KQM'), SECRETO, AHORA)).toBe('vinculado');
    expect(await procesarEntrante(repo, mensaje('ORGA-7KQM', { desde: '+50379990000' }), SECRETO, AHORA)).toBe('codigo_invalido');
  });

  it('un código inventado no vincula', async () => {
    const { repo } = repoEnMemoria();
    expect(await procesarEntrante(repo, mensaje('ORGA-ZZZZ'), SECRETO, AHORA)).toBe('codigo_invalido');
  });

  it('no duplica si Twilio reenvía el mismo MessageSid', async () => {
    const { repo, entrantes } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    await procesarEntrante(repo, mensaje('ORGA-7KQM'), SECRETO, AHORA);
    const m = mensaje('Pagar internet', { id: 'SM-REPETIDO' });
    expect(await procesarEntrante(repo, m, SECRETO, AHORA)).toBe('guardado');
    expect(await procesarEntrante(repo, m, SECRETO, AHORA)).toBe('duplicado');
    expect(entrantes).toHaveLength(1);
  });

  it('un número no vinculado no guarda nada', async () => {
    const { repo, entrantes } = repoEnMemoria();
    expect(await procesarEntrante(repo, mensaje('Hola, soy un desconocido'), SECRETO, AHORA)).toBe('no_vinculado');
    expect(entrantes).toHaveLength(0);
  });

  it('si el número estaba en otra cuenta, pasa a la que mandó el código nuevo', async () => {
    const { repo, links } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-AAAA');
    await procesarEntrante(repo, mensaje('ORGA-AAAA'), SECRETO, AHORA);
    await crearCodigoVinculo(repo, 'user_2', SECRETO, AHORA, () => 'ORGA-BBBB');
    await procesarEntrante(repo, mensaje('ORGA-BBBB'), SECRETO, AHORA);
    expect(links.find((l) => l.userId === 'user_1')?.phoneE164).toBeNull();
    expect(links.find((l) => l.userId === 'user_2')?.phoneE164).toBe('+50370001234');
  });

  it('un audio sin texto se guarda con un resumen claro', async () => {
    const { repo, entrantes } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    await procesarEntrante(repo, mensaje('ORGA-7KQM'), SECRETO, AHORA);
    await procesarEntrante(repo, mensaje('', { medios: 1 }), SECRETO, AHORA);
    expect(entrantes[0].gist).toBe('(audio o archivo)');
  });
});

describe('crearCodigoVinculo y estadoVinculo', () => {
  it('si el código sale repetido con otra persona, genera otro', async () => {
    const { repo } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-AAAA');
    const salidas = ['ORGA-AAAA', 'ORGA-CCCC'];
    const { codigo } = await crearCodigoVinculo(repo, 'user_2', SECRETO, AHORA, () => salidas.shift()!);
    expect(codigo).toBe('ORGA-CCCC');
  });

  it('el estado muestra solo los últimos 4 dígitos', async () => {
    const { repo } = repoEnMemoria();
    expect(await estadoVinculo(repo, 'user_1', AHORA)).toEqual({ vinculado: false, ultimos4: null, pendiente: false });
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    expect((await estadoVinculo(repo, 'user_1', AHORA)).pendiente).toBe(true);
    await procesarEntrante(repo, mensaje('ORGA-7KQM'), SECRETO, AHORA);
    expect(await estadoVinculo(repo, 'user_1', AHORA)).toEqual({ vinculado: true, ultimos4: '1234', pendiente: false });
  });
});

describe('procesarEntrante y la IA', () => {
  it('un mensaje nuevo queda en cola para la IA (pending) y avisa su id; un duplicado no', async () => {
    const { repo, entrantes } = repoEnMemoria();
    await crearCodigoVinculo(repo, 'user_1', SECRETO, AHORA, () => 'ORGA-7KQM');
    await procesarEntrante(repo, mensaje('ORGA-7KQM'), SECRETO, AHORA);
    const avisados: string[] = [];
    const m = mensaje('', { medios: 1, crudo: { NumMedia: '1', MediaUrl0: 'https://api.twilio.com/x', MediaContentType0: 'audio/ogg' } });
    await procesarEntrante(repo, m, SECRETO, AHORA, (id) => avisados.push(id));
    await procesarEntrante(repo, m, SECRETO, AHORA, (id) => avisados.push(id));
    expect(avisados).toEqual([entrantes[0].id]);
    expect(entrantes[0]).toMatchObject({ kind: 'audio', aiStatus: 'pending', gist: 'Nota de voz' });
  });
});
