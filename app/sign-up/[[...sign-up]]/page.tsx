import { redirect } from 'next/navigation';

// Registro de Clerk: cerrado. Lleva al formulario de lista de espera de la landing.
export default function SignUpPage() {
  redirect('/#lista');
}
