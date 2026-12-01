import Shell from '@/chrome/Shell';

// Pantallas de la app: barra lateral (escritorio) + barra inferior (celular).
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
