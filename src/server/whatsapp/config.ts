/* =========================================================
   ORGAAA · WHATSAPP · CONFIGURACIÓN (variables de entorno)
   Nunca se imprimen valores: solo se usan.
   - TWILIO_AUTH_TOKEN: valida la firma de Twilio.
   - WHATSAPP_CODIGO_SECRETO (opcional): clave para cifrar los códigos. Si no está, se usa el Auth Token.
   - TWILIO_SANDBOX_JOIN (opcional): el mensaje "join palabra-palabra" del sandbox, para mostrarlo en la app.
   - TWILIO_WEBHOOK_URL (opcional): URL exacta configurada en Twilio, si la del pedido no coincide.
   ========================================================= */

// Número de WhatsApp de Orga (Twilio Sandbox).
export const NUMERO_ORGA = '+17372212163';

export function tokenTwilio(): string | null {
  return process.env.TWILIO_AUTH_TOKEN || null;
}

export function secretoCodigos(): string | null {
  return process.env.WHATSAPP_CODIGO_SECRETO || process.env.TWILIO_AUTH_TOKEN || null;
}

export function unionSandbox(): string | null {
  const j = process.env.TWILIO_SANDBOX_JOIN?.trim();
  return j ? j : null;
}

// enlaceWa() arma el link wa.me con un texto precargado.
export function enlaceWa(texto: string): string {
  return `https://wa.me/${NUMERO_ORGA.replace('+', '')}?text=${encodeURIComponent(texto)}`;
}
