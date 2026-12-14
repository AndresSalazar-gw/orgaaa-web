/* =========================================================
   ORGAAA · IA · ¿ORGA SIGUE LEYENDO ESTE MENSAJE?
   Lo usa /api/inbox para mostrar "Orga está leyendo…" en vez de "→ tarea".
   Si quedó trabado (la función se cortó), a los pocos minutos vuelve el "→ tarea" manual.
   ========================================================= */
import { MINUTOS_ATASCADO } from './config';

type ConEstado = { aiStatus: string | null; aiAt: Date | null; receivedAt: Date; taskId: string | null };

export function leyendo(m: ConEstado, ahora: Date): boolean {
  if (m.taskId) return false;
  if (m.aiStatus !== 'pending' && m.aiStatus !== 'processing') return false;
  const desde = (m.aiAt ?? m.receivedAt).getTime();
  return ahora.getTime() - desde < MINUTOS_ATASCADO * 60_000;
}
