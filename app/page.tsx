'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUI } from '@/state/ui';
import { guard } from '@/lib/routes';

// Ruta "/": manda a la pantalla que corresponde (Hoy con sesión, Bienvenida sin sesión).
// También entiende los links viejos con #hash (ej. /#hoy → /hoy).
export default function Home() {
  const router = useRouter();
  const hydrated = useUI((u) => u.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    router.replace('/' + guard(location.hash.slice(1) || 'hoy'));
  }, [hydrated, router]);
  return null;
}
