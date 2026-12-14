/* =========================================================
   ORGAAA · SESIÓN (Clerk)
   Clerk es quien sabe si hay sesión. Acá:
   - applyUser(user)  → copia la sesión de Clerk al estado guardado (S.authed, perfil, onboarded).
   - setClerk(clerk)  → Providers registra la instancia de Clerk para usarla fuera de React.
   - signOutClerk()   → cierra la sesión de Clerk (lo usa logout()).
   - markOnboarded()  → recuerda en Clerk que ya terminó Crear perfil (sirve en otro dispositivo).
   - authError(err)   → traduce los errores de Clerk a mensajes cortos con voseo.
   - finishAuth(...)  → navega después de signIn/signUp.finalize() respetando decorateUrl.
   ========================================================= */
import type { useClerk, useUser } from '@clerk/nextjs';
import { isClerkAPIResponseError } from '@clerk/nextjs/errors';
import { setS } from '@/state/store';
import { go } from '@/lib/routes';

type Clerk = ReturnType<typeof useClerk>;
export type ClerkUser = NonNullable<ReturnType<typeof useUser>['user']>;

let clerk: Clerk | null = null;
export const setClerk = (c: Clerk) => {
  clerk = c;
};
export const currentUser = (): ClerkUser | null => (clerk?.user as ClerkUser | null | undefined) ?? null;

// applyUser() deja el estado local igual a la sesión de Clerk (null = sin sesión).
export function applyUser(user: ClerkUser | null): void {
  setS((s) => {
    if (!user) {
      s.authed = false;
      return;
    }
    const email = user.primaryEmailAddress?.emailAddress ?? '';
    const meta = (user.unsafeMetadata ?? {}) as { onboarded?: boolean };
    // Otra cuenta que la guardada en este navegador: el perfil local no es suyo.
    if (email && s.profile.email !== email) {
      s.profile.email = email;
      s.profile.name = user.firstName ?? '';
      s.onboarded = false;
    }
    if (!s.profile.name && user.firstName) s.profile.name = user.firstName;
    if (meta.onboarded) s.onboarded = true;
    s.authed = true;
  });
}

// signOutClerk() cierra la sesión en Clerk (sin recargar: la app ya navega sola).
// redirectUrl: a dónde va Clerk después (si no se pasa, usa afterSignOutUrl del layout).
export async function signOutClerk(redirectUrl?: string): Promise<void> {
  try {
    await clerk?.signOut(redirectUrl ? { redirectUrl } : undefined);
  } catch {}
}

// markOnboarded() guarda en Clerk que ya hizo el onboarding.
export function markOnboarded(): void {
  const user = currentUser();
  if (!user) return;
  user.update({ unsafeMetadata: { ...user.unsafeMetadata, onboarded: true } }).catch(() => {});
}

// errCode() saca el código de error de Clerk (API o runtime).
function errCode(err: unknown): string {
  if (isClerkAPIResponseError(err)) return err.errors[0]?.code ?? '';
  if (err && typeof err === 'object' && 'code' in err) return String((err as { code: unknown }).code);
  return '';
}

const MSG: Record<string, string> = {
  form_identifier_not_found: 'Ese correo todavía no tiene acceso.',
  form_identifier_exists: 'Ese correo ya tiene cuenta. Iniciá sesión.',
  form_param_format_invalid: 'Revisá tu correo',
  form_param_nil: 'Revisá tu correo',
  form_code_incorrect: 'Ese código no es. Probá de nuevo.',
  verification_expired: 'El código venció. Pedí otro.',
  verification_failed: 'Demasiados intentos. Pedí otro código.',
  too_many_requests: 'Muchos intentos. Esperá un toque.',
  session_exists: 'Ya tenés la sesión abierta.',
  captcha_invalid: 'No pudimos verificar que sos humano. Probá de nuevo.',
  strategy_for_user_invalid: 'Esa cuenta entra de otra forma. Probá con Google.',
};

// isAuthCode() dice si el error de Clerk es ese código.
export const isAuthCode = (err: unknown, code: string) => errCode(err) === code;

// authError() devuelve el mensaje para el toast.
export function authError(err: unknown): string {
  const code = errCode(err);
  return MSG[code] ?? 'Algo falló. Probá de nuevo.';
}

type NavigateArgs = { session: { user?: unknown } | null; decorateUrl: (url: string) => string };

// finishAuth() se usa como navigate de finalize(): sincroniza y entra a la ruta.
// El usuario sale de la sesión nueva (clerk.user puede no estar listo todavía);
// nunca aplicamos null acá, así no rebota a la bienvenida.
export function finishAuth(route: string, before?: () => void) {
  return ({ session, decorateUrl }: NavigateArgs) => {
    const user = (session?.user as ClerkUser | undefined) ?? currentUser();
    if (user) applyUser(user);
    else setS((s) => void (s.authed = true));
    before?.();
    const url = decorateUrl('/' + route);
    if (url.startsWith('http')) {
      window.location.href = url;
      return;
    }
    go(route);
  };
}
