import type { Metadata } from 'next';
import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Inicio from '@/screens/landing/Inicio';
import { tieneAcceso } from '@/server/sesion';

const TITULO = 'Orga · Del caos, te ordenaaa.';
const DESCRIPCION =
  'Le escribís a Orga por WhatsApp —texto, audio o foto— y tu día aparece ordenado. Anotate en la lista de espera.';

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRIPCION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Orga',
    locale: 'es_SV',
    title: TITULO,
    description: DESCRIPCION,
    images: [{ url: '/assets/icons/preview-1024.png', width: 1024, height: 1024, alt: 'ORGAAA' }],
  },
  twitter: { card: 'summary', title: TITULO, description: DESCRIPCION, images: ['/assets/icons/preview-1024.png'] },
};

// Ruta "/": la landing pública. Si ya hay sesión de alguien con acceso, va directo a la app.
export default async function Page() {
  let entrar = false;
  try {
    const { userId } = await auth();
    entrar = !!userId && (await tieneAcceso(userId));
  } catch {
    // Si Clerk no responde, se muestra la landing igual.
  }
  if (entrar) redirect('/hoy');
  return <Inicio />;
}
