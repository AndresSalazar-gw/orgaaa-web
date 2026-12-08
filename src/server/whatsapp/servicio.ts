/* =========================================================
   ORGAAA · WHATSAPP · LÓGICA (sin Next, sin Drizzle, sin proveedor)
   - procesarEntrante(): qué hacer con cada mensaje que llega.
   - crearCodigoVinculo(): el código que muestra la app para vincular el número.
   - estadoVinculo(): si la persona ya tiene número vinculado.
   WhatsApp es SOLO ENTRADA: nada de esto responde por WhatsApp.
   Habla con la base a través de WhatsappRepo (real en repo.ts; los tests usan uno en memoria).
   ========================================================= */
import type { InboundMessage, WhatsappLink } from '../db/schema';
import { codigoEn, generarCodigo, hashCodigo, VIGENCIA_CODIGO_MS } from './codigo';
import type { MensajeEntrante } from './proveedor';

export interface WhatsappRepo {
  // Vínculo pendiente que tiene ese código (por su hash). null si no existe o ya se usó.
  buscarPorCodigo(hash: string): Promise<WhatsappLink | null>;
  // Vínculo ya verificado de ese número. null si el número no está vinculado.
  buscarVerificadoPorNumero(numero: string): Promise<WhatsappLink | null>;
  // Vincula el número a esa fila: guarda el número, marca verificado y borra el código.
  // Si el número estaba en otra cuenta, se lo saca (el que manda el código demuestra que es suyo).
  vincular(linkId: string, numero: string, ahora: Date): Promise<void>;
  // Guarda un mensaje entrante. Devuelve false si ya estaba (mismo proveedor + mismo id).
  guardarEntrante(datos: NuevoEntrante): Promise<boolean>;
  // Crea o reemplaza el código pendiente de la persona. Tira CodigoRepetidoError si el hash ya existe.
  guardarCodigo(userId: string, hash: string, venceEn: Date): Promise<void>;
  leerVinculo(userId: string): Promise<WhatsappLink | null>;
  listarEntrantes(userId: string, limite: number): Promise<InboundMessage[]>;
}

export type NuevoEntrante = {
  userId: string;
  source: 'wa';
  externalId: string;
  fromName: string | null;
  fromHandle: string;
  chatName: string | null;
  body: string;
  gist: string;
  receivedAt: Date;
  raw: Record<string, string>;
};

export class CodigoRepetidoError extends Error {
  constructor() {
    super('El código ya existe.');
    this.name = 'CodigoRepetidoError';
  }
}

export type Resultado =
  | 'ignorado_union' // "join …" del sandbox de Twilio
  | 'vinculado'
  | 'codigo_invalido' // no existe o ya se usó
  | 'codigo_vencido'
  | 'guardado'
  | 'duplicado' // el proveedor reenvió el mismo mensaje
  | 'no_vinculado'; // número desconocido: no se guarda nada (privacidad)

const UNION_SANDBOX = /^join\s+[a-z0-9-]+$/i;

// resumen() arma el texto corto que se ve en "Te escribieron".
export function resumen(texto: string, medios: number): string {
  const t = texto.replace(/\s+/g, ' ').trim();
  if (!t) return medios > 0 ? '(audio o archivo)' : '(mensaje vacío)';
  return t.length > 140 ? t.slice(0, 139).trimEnd() + '…' : t;
}

// procesarEntrante() decide qué hacer con un mensaje que llegó por WhatsApp.
export async function procesarEntrante(
  repo: WhatsappRepo,
  m: MensajeEntrante,
  secreto: string,
  ahora: Date,
): Promise<Resultado> {
  // 1) El "join palabra-palabra" del sandbox no es un mensaje para Orga.
  if (UNION_SANDBOX.test(m.texto)) return 'ignorado_union';

  // 2) ¿Trae un código de vinculación? Entonces es para vincular, no se guarda como mensaje.
  const codigo = codigoEn(m.texto);
  if (codigo) {
    const link = await repo.buscarPorCodigo(hashCodigo(codigo, secreto));
    if (!link) return 'codigo_invalido';
    if (!link.codeExpiresAt || link.codeExpiresAt.getTime() <= ahora.getTime()) return 'codigo_vencido';
    await repo.vincular(link.id, m.desde, ahora);
    return 'vinculado';
  }

  // 3) Mensaje normal: solo se guarda si el número está vinculado a alguien.
  const link = await repo.buscarVerificadoPorNumero(m.desde);
  if (!link) return 'no_vinculado';
  const nuevo = await repo.guardarEntrante({
    userId: link.userId,
    source: 'wa',
    externalId: m.id,
    fromName: m.nombre,
    fromHandle: m.desde,
    chatName: 'WhatsApp',
    body: m.texto,
    gist: resumen(m.texto, m.medios),
    receivedAt: m.recibidoEn,
    raw: m.crudo,
  });
  return nuevo ? 'guardado' : 'duplicado';
}

// crearCodigoVinculo() genera un código nuevo para la persona (reemplaza el anterior si había).
export async function crearCodigoVinculo(
  repo: WhatsappRepo,
  userId: string,
  secreto: string,
  ahora: Date,
  generar: () => string = generarCodigo,
): Promise<{ codigo: string; venceEn: Date }> {
  const venceEn = new Date(ahora.getTime() + VIGENCIA_CODIGO_MS);
  // Si justo sale un código que otra persona tiene pendiente, se prueba con otro.
  for (let intento = 0; intento < 5; intento++) {
    const codigo = generar();
    try {
      await repo.guardarCodigo(userId, hashCodigo(codigo, secreto), venceEn);
      return { codigo, venceEn };
    } catch (e) {
      if (!(e instanceof CodigoRepetidoError)) throw e;
    }
  }
  throw new Error('No se pudo generar un código. Probá otra vez.');
}

// estadoVinculo() dice si hay número vinculado (solo los últimos 4 dígitos) o un código pendiente.
export async function estadoVinculo(
  repo: WhatsappRepo,
  userId: string,
  ahora: Date,
): Promise<{ vinculado: boolean; ultimos4: string | null; pendiente: boolean }> {
  const link = await repo.leerVinculo(userId);
  const vinculado = !!(link?.verifiedAt && link.phoneE164);
  const pendiente = !!(link?.verifyCodeHash && link.codeExpiresAt && link.codeExpiresAt.getTime() > ahora.getTime());
  return { vinculado, ultimos4: vinculado ? link!.phoneE164!.slice(-4) : null, pendiente };
}
