import { redirect } from 'next/navigation';

// Ruta /bienvenida: ahora la bienvenida es la landing pública ("/").
// (La pantalla src/screens/entry/Bienvenida.tsx queda guardada.)
export default function Page() {
  redirect('/');
}
