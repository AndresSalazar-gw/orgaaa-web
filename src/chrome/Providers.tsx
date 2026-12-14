'use client';
/* =========================================================
   ORGAAA · ARRANQUE (contrato fijo, no editar sin avisar)
   1) Lee el estado guardado (localStorage) una sola vez, ya en el navegador.
   2) Registra el router de Next.js para que go() funcione desde cualquier lado.
   3) Copia la sesión de Clerk al estado (S.authed, perfil) cada vez que cambia.
      Acceso cerrado: si el correo no está permitido, cierra la sesión y manda a /lista-espera.
      Con sesión, el estado sale de la base (modo cuenta); sin sesión, de la demo.
   4) Mantiene UI.route igual a la URL y aplica guard() (sin sesión → bienvenida, etc.).
   5) Hasta leer localStorage Y saber si hay sesión en Clerk no dibuja nada
      (así no parpadea la demo ni rebota al volver de Google). Excepción: la landing ("/").
   ========================================================= */
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useClerk, useUser } from '@clerk/nextjs';
import { consultarAcceso, recordarCorreoEnEspera } from '@/lib/acceso';
import { applyUser, setClerk, signOutClerk, type ClerkUser } from '@/lib/auth';
import { loadS, setS, useS } from '@/state/store';
import { sincronizarSesion } from '@/state/sync';
import { setUI, UI, useUI } from '@/state/ui';
import { guard, rutaUrl, setNavigator, type RouteName } from '@/lib/routes';
import Chrome from '@/chrome/Chrome';

export default function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useUI((u) => u.hydrated);
  const authed = useS((s) => s.authed);
  const clerk = useClerk();
  const { isLoaded, user } = useUser();
  const loaded = useRef(false);

  useEffect(() => setClerk(clerk), [clerk]);

  // Arranque: leer localStorage y limpiar lo que no tiene sentido después de recargar.
  useEffect(() => {
    loaded.current = true;
    loadS();
    setS((s) => {
      s.inbox.forEach((m) => {
        m.fresh = false;
        m.reading = false;
      });
      if (s.focus && s.focus.start + s.focus.dur - Date.now() <= 0) s.focus = null;
    });
  }, []);

  // Sesión: cuando Clerk ya sabe quién es (o que no hay nadie), lo pasamos al estado.
  // Recién ahí marcamos hydrated, así guard() decide con la sesión real.
  // Con usuario de Clerk la app pasa a modo cuenta (datos de la base, ver src/state/sync.ts);
  // sin usuario queda en demo, exactamente como antes.
  const userKey = user ? `${user.id}:${user.updatedAt?.valueOf() ?? ''}` : '';
  useEffect(() => {
    if (!isLoaded || !loaded.current) return;
    let vivo = true;
    const u = (user as ClerkUser | null | undefined) ?? null;
    const onboarded = !!(u?.unsafeMetadata as { onboarded?: boolean } | undefined)?.onboarded;
    void (async () => {
      // Acceso cerrado: antes de entrar, el servidor confirma que el correo está en la lista.
      // Si no está: se cierra la sesión y va a "Todavía estás en lista de espera".
      // (Si no se pudo preguntar, sigue: las rutas del servidor igual responden 403.)
      if (u && (await consultarAcceso()) === false) {
        if (!vivo) return;
        recordarCorreoEnEspera(u.primaryEmailAddress?.emailAddress ?? '');
        await signOutClerk('/lista-espera');
        return;
      }
      await sincronizarSesion(u ? u.id : null, onboarded);
      if (!vivo) return;
      applyUser(u);
      setUI((x) => void (x.hydrated = true));
    })();
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, userKey]);

  useEffect(() => setNavigator((p) => router.push(p)), [router]);

  // La URL manda: cada vez que cambia, pasamos por guard() y actualizamos UI.route.
  useEffect(() => {
    if (!hydrated) return;
    const r = pathname.replace(/^\//, '');
    if (!r) return; // "/" lo resuelve app/page.tsx
    const ok = guard(r);
    if (ok !== r) {
      router.replace(rutaUrl(ok));
      return;
    }
    // Al entrar al Recap, empieza desde la primera lámina.
    if (ok === 'recap' && UI().route !== 'recap') setS((s) => void (s.recapI = 0));
    setUI((u) => void (u.route = ok as RouteName));
  }, [pathname, hydrated, authed, router]);

  // La landing pública ("/") se dibuja ya (también en el servidor), sin las capas de la app:
  // no espera a Clerk ni a localStorage.
  if (pathname === '/') return <>{children}</>;
  if (!hydrated) return null;
  return (
    <>
      <Chrome />
      {children}
    </>
  );
}
