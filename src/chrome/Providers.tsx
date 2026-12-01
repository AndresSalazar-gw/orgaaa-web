'use client';
/* =========================================================
   ORGAAA · ARRANQUE (contrato fijo, no editar sin avisar)
   1) Lee el estado guardado (localStorage) una sola vez, ya en el navegador.
   2) Registra el router de Next.js para que go() funcione desde cualquier lado.
   3) Mantiene UI.route igual a la URL y aplica guard() (sin sesión → bienvenida, etc.).
   4) Hasta leer localStorage no dibuja nada (así no parpadea la demo de ejemplo).
   ========================================================= */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { loadS, setS } from '@/state/store';
import { setUI, UI, useUI } from '@/state/ui';
import { guard, setNavigator, type RouteName } from '@/lib/routes';
import Chrome from '@/chrome/Chrome';

export default function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useUI((u) => u.hydrated);

  // Arranque: leer localStorage y limpiar lo que no tiene sentido después de recargar.
  useEffect(() => {
    loadS();
    setS((s) => {
      s.inbox.forEach((m) => {
        m.fresh = false;
        m.reading = false;
      });
      if (s.focus && s.focus.start + s.focus.dur - Date.now() <= 0) s.focus = null;
    });
    setUI((u) => void (u.hydrated = true));
  }, []);

  useEffect(() => setNavigator((p) => router.push(p)), [router]);

  // La URL manda: cada vez que cambia, pasamos por guard() y actualizamos UI.route.
  useEffect(() => {
    if (!hydrated) return;
    const r = pathname.replace(/^\//, '');
    if (!r) return; // "/" lo resuelve app/page.tsx
    const ok = guard(r);
    if (ok !== r) {
      router.replace('/' + ok);
      return;
    }
    // Al entrar al Recap, empieza desde la primera lámina.
    if (ok === 'recap' && UI().route !== 'recap') setS((s) => void (s.recapI = 0));
    setUI((u) => void (u.route = ok as RouteName));
  }, [pathname, hydrated, router]);

  if (!hydrated) return null;
  return (
    <>
      <Chrome />
      {children}
    </>
  );
}
