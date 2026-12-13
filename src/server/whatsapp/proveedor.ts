/* =========================================================
   ORGAAA · WHATSAPP · INTERFAZ DEL PROVEEDOR
   Orga recibe WhatsApp por un "proveedor" (hoy Twilio Sandbox; después Meta Cloud API).
   Cada proveedor sabe dos cosas: validar que el pedido viene de verdad de él y leer el mensaje.
   La lógica de Orga (vincular, guardar) no sabe cuál es: usa solo esta interfaz.
   Para agregar Meta: crear meta.ts que implemente ProveedorWhatsApp y una ruta /api/whatsapp/meta.
   Sin dependencias de Next.js.
   ========================================================= */

// Lo que llega al webhook, tal cual (para validar la firma hace falta el cuerpo exacto y la URL).
export type PedidoWebhook = {
  url: string; // URL completa que llamó el proveedor (https://…/api/whatsapp/twilio)
  encabezado: (nombre: string) => string | null;
  cuerpo: string; // cuerpo crudo, sin parsear
};

// Un mensaje de WhatsApp ya leído, igual para cualquier proveedor.
export type MensajeEntrante = {
  proveedor: 'twilio' | 'meta';
  id: string; // id del mensaje en el proveedor (Twilio: MessageSid). Sirve para no duplicar.
  desde: string; // número de quien escribe, en formato +50370000000
  nombre: string | null; // nombre de perfil de WhatsApp
  texto: string;
  medios: number; // cuántos adjuntos trae (audio, foto…)
  recibidoEn: Date;
  crudo: Record<string, string>; // los campos originales, para revisar si algo falla
};

export interface ProveedorWhatsApp {
  nombre: MensajeEntrante['proveedor'];
  // true si el pedido viene de verdad del proveedor (firma válida).
  validarFirma(pedido: PedidoWebhook): boolean;
  // Lee los mensajes del pedido (Twilio manda uno; Meta puede mandar varios). Vacío si no hay.
  leerMensajes(pedido: PedidoWebhook, ahora: Date): MensajeEntrante[];
  // Respuesta para el proveedor. Orga NUNCA contesta por WhatsApp: siempre vacía.
  respuestaVacia(): { cuerpo: string; tipo: string };
}

// numeroE164() limpia un número ("whatsapp:+503 7000-0000" → "+50370000000"). null si no parece un número.
export function numeroE164(crudo: string | null | undefined): string | null {
  if (!crudo) return null;
  const sinPrefijo = crudo.replace(/^whatsapp:/i, '').trim();
  const digitos = sinPrefijo.replace(/[^\d]/g, '');
  if (digitos.length < 8 || digitos.length > 15) return null;
  return '+' + digitos;
}
