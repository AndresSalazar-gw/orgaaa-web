/* =========================================================
   ORGAAA · LÍMITE DE PEDIDOS POR USUARIO
   Ventana deslizante en memoria: cada clave (userId) puede hacer `max` pedidos por `ventanaMs`.
   Ojo: vive en la memoria de cada instancia del servidor (en Vercel puede haber varias), así que
   frena abusos y bucles de un navegador, no es un límite global exacto.
   No depende de Next.js.
   ========================================================= */

export type Limitador = { permitir(clave: string, ahora?: number): boolean };

export function crearLimitador({ max, ventanaMs }: { max: number; ventanaMs: number }): Limitador {
  const pedidos = new Map<string, number[]>();
  let ultimaLimpieza = 0;
  return {
    // permitir() anota el pedido y dice si entra en el límite.
    permitir(clave, ahora = Date.now()) {
      // Cada tanto se borran las claves viejas para que el mapa no crezca sin fin.
      if (ahora - ultimaLimpieza > ventanaMs * 5) {
        for (const [k, v] of pedidos) if (!v.length || v[v.length - 1] <= ahora - ventanaMs) pedidos.delete(k);
        ultimaLimpieza = ahora;
      }
      const recientes = (pedidos.get(clave) ?? []).filter((t) => t > ahora - ventanaMs);
      if (recientes.length >= max) {
        pedidos.set(clave, recientes);
        return false;
      }
      recientes.push(ahora);
      pedidos.set(clave, recientes);
      return true;
    },
  };
}
