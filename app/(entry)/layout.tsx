import EntryLayout from '@/chrome/EntryLayout';

// Pantallas de entrada (bienvenida, login, registro, intro, crear perfil): sin barra lateral.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <EntryLayout>{children}</EntryLayout>;
}
