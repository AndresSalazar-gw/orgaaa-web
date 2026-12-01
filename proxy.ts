import { clerkMiddleware } from '@clerk/nextjs/server';

// Proxy (antes "middleware" en Next.js): Clerk lee la sesión en cada pedido.
// Las rutas se protegen en el cliente con guard() (src/lib/routes.ts).
export default clerkMiddleware();

export const config = {
  matcher: [
    // Todo menos archivos internos de Next.js y estáticos (salvo que vengan con query).
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Siempre para las rutas de API.
    '/(api|trpc)(.*)',
  ],
};
