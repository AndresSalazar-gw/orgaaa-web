import type { Metadata, Viewport } from 'next';
import { Big_Shoulders, Geist, Caveat } from 'next/font/google';
import './globals.css';
import { ClerkProvider } from '@clerk/nextjs';
import Providers from '@/chrome/Providers';
import { baseDeMetadatos } from '@/lib/sitio';

// Fuentes de Google, servidas por Next.js (sin pedidos externos en el navegador).
const geist = Geist({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-geist' });
// Big Shoulders va como fuente variable (sin "weight") para poder pedir el eje opsz:
// con opsz 72 recupera el corte "Display" de la versión vieja (ver fonts.condVariation).
const cond = Big_Shoulders({ subsets: ['latin'], axes: ['opsz'], variable: '--font-cond' });
const hand = Caveat({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-hand' });

// Metadatos: título, descripción, íconos y web app instalable.
export const metadata: Metadata = {
  // URL base para Open Graph y canonical: sale de NEXT_PUBLIC_SITE_URL (sin dominio escrito a mano).
  metadataBase: baseDeMetadatos(),
  title: 'ORGAAA · Web',
  description:
    'ORGAAA junta tus pendientes de WhatsApp, Slack, Calendar y Notion, los ordena con IA y te dice cómo empezar.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/assets/icons/favicon.ico', sizes: 'any' },
      { url: '/assets/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/icons/favicon-16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/assets/icons/apple-touch-icon.png', sizes: '180x180' }],
  },
  appleWebApp: { capable: true, title: 'Orga', statusBarStyle: 'black-translucent' },
  other: { 'mobile-web-app-capable': 'yes' },
};

// Color naranja de la barra del navegador en el celular.
export const viewport: Viewport = { themeColor: '#EF7A35', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${geist.variable} ${cond.variable} ${hand.variable}`}>
      <body>
        {/* Clerk maneja la sesión; las pantallas de login son nuestras (src/screens/entry). */}
        <ClerkProvider signInUrl="/iniciar-sesion" signUpUrl="/" afterSignOutUrl="/">
          <Providers>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
