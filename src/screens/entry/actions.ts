/* =========================================================
   ORGAAA · ACCIONES DE ENTRADA
   Intro y crear perfil. El login/registro real vive en Clerk (IniciarSesion, Registro).
   setopt vive en @/state/actions (setOpt).
   ========================================================= */
import { coachStart } from '@/chrome/coach';
import { markOnboarded } from '@/lib/auth';
import { userName } from '@/lib/core';
import { go } from '@/lib/routes';
import { S, setS } from '@/state/store';
import { toast } from '@/state/ui';

// a = Noche, b = Naranja. (El tema "Manchón", 'c', se quitó.)
export type BrandOpt = 'a' | 'b';

const APPS = ['wa', 'gcal', 'slack', 'notion'] as const;

// brandOpt() es la vista de la bienvenida (Noche por defecto).
// Si alguien tenía guardado 'c' (Manchón, ya no existe), cae en Noche.
export function brandOpt(raw: string | undefined = S().brandOpt): BrandOpt {
  switch (raw) {
    case 'a':
    case 'b':
      return raw;
    default:
      return 'a';
  }
}

// capName() guarda el nombre escrito en Crear perfil (trim, como en la versión sin React).
export function capName(): void {
  setS((s) => {
    s.profile.name = s.profile.name.trim();
  });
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
    s.onboarded = true;
  });
  markOnboarded();
  toast(`Bienvenid@, ${userName()} ✳`);
  go('hoy');
  if (!S().coachDone) setTimeout(coachStart, 700);
}
