/* =========================================================
   ORGAAA · ACCIONES DE ENTRADA
   loginGoogle, googlePick, intro, crear perfil y submit de login/registro.
   setopt vive en @/state/actions (setOpt).
   ========================================================= */
import { coachStart } from '@/chrome/coach';
import { userName } from '@/lib/core';
import { go } from '@/lib/routes';
import { S, setS } from '@/state/store';
import { toast } from '@/state/ui';

export type BrandOpt = 'a' | 'b' | 'c';

const APPS = ['wa', 'gcal', 'slack', 'notion'] as const;

// brandOpt() es la propuesta visual de la bienvenida (c = Manchón por defecto).
export function brandOpt(raw: string | undefined = S().brandOpt): BrandOpt {
  switch (raw) {
    case 'a':
    case 'b':
    case 'c':
      return raw;
    default:
      return 'c';
  }
}

// capName() guarda el nombre escrito en Crear perfil (trim, como en la versión sin React).
export function capName(): void {
  setS((s) => {
    s.profile.name = s.profile.name.trim();
  });
}

// loginGoogle() entra de una (ya onboarded) con el correo de Andrea si no hay uno.
export function loginGoogle(): void {
  setS((s) => {
    s.authed = true;
    s.onboarded = true;
    if (!s.profile.email) s.profile.email = 'andrea.m@gmail.com';
  });
  toast('Hola de nuevo ✳');
  go('hoy');
}

// googlePick() toma nombre y correo de la cuenta simulada y arranca la intro.
export function googlePick(n: string, m: string): void {
  setS((s) => {
    s.authed = true;
    s.profile.name = n.split(' ')[0];
    s.profile.email = m;
    s.introI = 0;
  });
  go('intro');
}

// introNext() pasa a la pestaña siguiente o a Crear perfil.
export function introNext(): void {
  if ((S().introI || 0) >= 3) {
    setS((s) => {
      s.pfI = 0;
    });
    go('crear-perfil');
    return;
  }
  setS((s) => {
    s.introI++;
  });
}

// introPrev() vuelve una pestaña (sin bajar de 0).
export function introPrev(): void {
  setS((s) => {
    s.introI = Math.max(0, s.introI - 1);
  });
}

// pfNext() avanza las 4 preguntas; en la de apps copia el toggle a sources.
export function pfNext(): void {
  capName();
  setS((s) => {
    if (s.pfI === 2) {
      for (const k of APPS) s.sources[k] = s.profile.apps.includes(k);
    }
    s.pfI = Math.min(3, s.pfI + 1);
  });
}

// pfPrev() vuelve a la pregunta anterior, o a la intro si estás en la 1.
export function pfPrev(): void {
  capName();
  if (!S().pfI) {
    go('intro');
    return;
  }
  setS((s) => {
    s.pfI--;
  });
}

// pfRubro() guarda a qué se dedica.
export function pfRubro(k: string): void {
  capName();
  setS((s) => {
    s.profile.rubro = k;
  });
}

// pfUso() prende/apaga un círculo de para qué lo va a usar.
export function pfUso(k: string): void {
  setS((s) => {
    const u = s.profile.uso;
    const i = u.indexOf(k);
    if (i >= 0) u.splice(i, 1);
    else u.push(k);
  });
}

// pfApp() prende/apaga una app que ya ocupa.
export function pfApp(k: string): void {
  setS((s) => {
    const u = s.profile.apps;
    const i = u.indexOf(k);
    if (i >= 0) u.splice(i, 1);
    else u.push(k);
  });
}

// pfFuente() guarda dónde nos conoció.
export function pfFuente(k: string): void {
  setS((s) => {
    s.profile.fuente = k;
  });
}

// pfDone() termina el onboarding, saluda y arranca el coach si no lo vio.
export function pfDone(): void {
  capName();
  setS((s) => {
    s.authed = true;
    s.onboarded = true;
  });
  toast(`Bienvenid@, ${userName()} ✳`);
  go('hoy');
  if (!S().coachDone) setTimeout(coachStart, 700);
}

// submitLogin() valida correo/clave (mensajes tal cual) y entra a Hoy.
export function submitLogin(email: string, pass: string): void {
  if (!/\S+@\S+\.\S+/.test(email)) {
    toast('Revisá tu correo');
    return;
  }
  if (pass.length < 6) {
    toast('Contraseña: mín. 6');
    return;
  }
  setS((s) => {
    s.profile.email = email.trim();
    s.authed = true;
    s.onboarded = true;
  });
  toast('Hola de nuevo ✳');
  go('hoy');
}

// submitRegistro() valida nombre/correo/clave y arranca la intro.
export function submitRegistro(name: string, email: string, pass: string): void {
  if (!name.trim()) {
    toast('¿Cómo te llamás?');
    return;
  }
  if (!/\S+@\S+\.\S+/.test(email)) {
    toast('Revisá tu correo');
    return;
  }
  if (pass.length < 6) {
    toast('Contraseña: mín. 6');
    return;
  }
  setS((s) => {
    s.profile.name = name.trim();
    s.profile.email = email.trim();
    s.authed = true;
    s.introI = 0;
  });
  go('intro');
}
