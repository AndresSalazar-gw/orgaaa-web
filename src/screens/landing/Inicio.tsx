'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { guard, isApp, isEntry, rutaUrl } from '@/lib/routes';
import { useS } from '@/state/store';
import { useUI } from '@/state/ui';
import Landing from './Landing';

// Inicio() es la ruta "/": la landing pública.
// Si ya hay sesión (y el servidor no la mandó directo a la app), entra a la app.
// También entiende los links viejos con #hash de una pantalla (ej. /#semana → /semana).
export default function Inicio() {
  const router = useRouter();
  const hydrated = useUI((u) => u.hydrated);
  const authed = useS((s) => s.authed);
  useEffect(() => {
    if (!hydrated || !authed) return;
    const h = location.hash.slice(1);
    router.replace(rutaUrl(guard(isApp(h) || isEntry(h) ? h : 'hoy')));
  }, [hydrated, authed, router]);
  return <Landing />;
}
