import { redirect } from 'next/navigation';

// Ruta /registro: el registro público está cerrado. Lleva al formulario de lista de espera de la landing.
// (La pantalla src/screens/entry/Registro.tsx queda guardada para cuando se abra.)
export default function Page() {
  redirect('/#lista');
}
