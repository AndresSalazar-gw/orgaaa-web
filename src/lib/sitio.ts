/* =========================================================
   ORGAAA · URL DEL SITIO
   Sale de NEXT_PUBLIC_SITE_URL (ej. https://orgaaa.app en producción). No se escribe el dominio a mano.
   ========================================================= */

// urlDelSitio() = la URL base sin "/" al final ('' si la variable no está).
export function urlDelSitio(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
}

// baseDeMetadatos() = la URL para metadataBase (Open Graph, canonical). Si falta o es inválida, localhost.
export function baseDeMetadatos(): URL {
  try {
    return new URL(urlDelSitio() || 'http://localhost:3000');
  } catch {
    return new URL('http://localhost:3000');
  }
}
