/* =========================================================
   ORGAAA · POST /api/whatsapp/twilio — webhook de Twilio ("A message comes in")
   - Firma inválida → 403.
   - Siempre responde rápido con TwiML vacío (<Response/>): Orga NUNCA contesta por WhatsApp.
   - La lógica (unirse al sandbox, vincular con código, guardar sin duplicar) está en
     src/server/whatsapp/servicio.ts; acá solo está el "enchufe" HTTP.
   - Cada mensaje nuevo se procesa con IA DESPUÉS de responder (after): transcribir, leer la foto,
     crear las tareas (src/server/ia). Twilio no espera nada de eso.
   ========================================================= */
import { after } from 'next/server';
import { getDb, SinBaseError } from '@/server/db/client';
import { procesarMensajesConIA } from '@/server/ia/correr';
import { secretoCodigos, tokenTwilio } from '@/server/whatsapp/config';
import type { PedidoWebhook } from '@/server/whatsapp/proveedor';
import { whatsappRepoDrizzle } from '@/server/whatsapp/repo';
import { procesarEntrante } from '@/server/whatsapp/servicio';
import { proveedorTwilio } from '@/server/whatsapp/twilio';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// Tiempo para la IA en segundo plano (descargar + transcribir + organizar).
export const maxDuration = 60;

// urlDelPedido() reconstruye la URL pública exacta que llamó Twilio (la que firmó).
// Detrás de Vercel el dominio y el https vienen en x-forwarded-host / x-forwarded-proto.
function urlDelPedido(req: Request): string {
  const fija = process.env.TWILIO_WEBHOOK_URL;
  if (fija) return fija;
  const u = new URL(req.url);
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || u.protocol.replace(':', '');
  const host = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || req.headers.get('host') || u.host;
  return `${proto}://${host}${u.pathname}${u.search}`;
}

export async function POST(req: Request) {
  const token = tokenTwilio();
  const proveedor = proveedorTwilio(token ?? '');
  const vacia = proveedor.respuestaVacia();
  const responder = (status = 200) =>
    new Response(status === 200 ? vacia.cuerpo : '', { status, headers: { 'Content-Type': vacia.tipo } });

  const pedido: PedidoWebhook = {
    url: urlDelPedido(req),
    encabezado: (n) => req.headers.get(n),
    cuerpo: await req.text(),
  };

  // 1) ¿Viene de verdad de Twilio?
  if (!token || !proveedor.validarFirma(pedido)) {
    console.warn('WhatsApp/Twilio: firma inválida o falta TWILIO_AUTH_TOKEN');
    return responder(403);
  }

  // 2) Procesar. Si algo falla, igual se responde 200 vacío (Twilio no tiene que reintentar
  //    por un error nuestro, y nunca le contestamos nada a la persona por WhatsApp).
  try {
    const secreto = secretoCodigos();
    if (!secreto) throw new Error('Falta la clave para los códigos.');
    const repo = whatsappRepoDrizzle(getDb());
    const ahora = new Date();
    const nuevos: string[] = [];
    for (const m of proveedor.leerMensajes(pedido, ahora)) {
      const r = await procesarEntrante(repo, m, secreto, ahora, (id) => nuevos.push(id));
      // Al registro solo va el resultado, nunca el texto ni el número.
      console.info('WhatsApp/Twilio:', r);
    }
    if (nuevos.length) after(() => procesarMensajesConIA(nuevos));
  } catch (e) {
    console.error('WhatsApp/Twilio:', e instanceof SinBaseError ? 'falta DATABASE_URL' : e instanceof Error ? e.name + ': ' + e.message : e);
  }
  return responder();
}
