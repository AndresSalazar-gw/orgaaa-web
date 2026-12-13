/* =========================================================
   ORGAAA · ACCIONES DE ENTRADA
   Intro y crear perfil. El login/registro real vive en Clerk (IniciarSesion, Registro).
   setopt vive en @/state/actions (setOpt).
   ========================================================= */
import { coachStart } from '@/chrome/coach';
import { markOnboarded } from '@/lib/auth';
import { uid, userName } from '@/lib/core';
import { NW_COLORS, NW_KW } from '@/lib/data';
import { go } from '@/lib/routes';
import { S, setS } from '@/state/store';
import type { Workspace } from '@/state/types';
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

// Pasos de Crear perfil: 0 nombre · 1 para qué · 2 espacios (opcional) · 3 apps · 4 dónde nos conociste.
export const PASO_ESPACIOS = 2;
export const PASO_APPS = 3;
export const ULTIMO_PASO = 4;

// pfNext() avanza las preguntas; en la de apps copia el toggle a sources.
export function pfNext(): void {
  capName();
  setS((s) => {
    if (s.pfI === PASO_APPS) {
      for (const k of APPS) s.sources[k] = s.profile.apps.includes(k);
    }
    s.pfI = Math.min(ULTIMO_PASO, s.pfI + 1);
  });
}

/* ---------- paso opcional: espacios ---------- */
// Espacios extra que se sugieren según lo que eligió en "¿Para qué lo vas a usar?".
const ESPACIOS_POR_USO: Record<string, string[]> = {
  u: ['Tesis', 'Grupo de estudio'],
  trabajo: ['Clientes', 'Proyectos'],
  vida: ['Casa', 'Salud', 'Familia'],
};
const BASE_POR_USO: Record<string, string> = { u: 'La U', trabajo: 'Trabajo', vida: 'Personal' };
// Tipo de cada sugerencia (sirve para las palabras clave con las que Orga clasifica).
const TIPO_ESPACIO: Record<string, string> = {
  'La U': 'La U',
  Tesis: 'La U',
  'Grupo de estudio': 'La U',
  Trabajo: 'Trabajo',
  Clientes: 'Trabajo',
  Proyectos: 'Proyecto',
};

// sugerenciasEspacios() = La U, Trabajo y Personal, más las que van con sus usos (esas primero).
export function sugerenciasEspacios(usos: string[]): string[] {
  const propias = usos.flatMap((u) => [BASE_POR_USO[u], ...(ESPACIOS_POR_USO[u] ?? [])]).filter(Boolean);
  return [...new Set([...propias, 'La U', 'Trabajo', 'Personal'])];
}

// yaTiene() = ¿ya hay un workspace con ese nombre? ("Trabajo · Homi" cuenta como Trabajo).
export function yaTiene(nombre: string, ws: Workspace[]): boolean {
  const n = nombre.toLowerCase();
  return ws.some((w) => {
    const x = w.name.toLowerCase();
    return x === n || x.startsWith(n + ' ');
  });
}

// pfEspacio() marca o desmarca una sugerencia.
export function pfEspacio(nombre: string): void {
  setS((s) => {
    const l = s.pfWs ?? [];
    s.pfWs = l.includes(nombre) ? l.filter((x) => x !== nombre) : [...l, nombre];
  });
}

// pfEspaciosCrear() crea los espacios marcados (los que no existan) y sigue.
export function pfEspaciosCrear(): void {
  const n = (S().pfWs ?? []).filter((x) => !yaTiene(x, S().workspaces)).length;
  setS((s) => {
    for (const nombre of s.pfWs ?? []) {
      if (yaTiene(nombre, s.workspaces as Workspace[])) continue;
      const type = TIPO_ESPACIO[nombre] ?? 'Personal';
      s.workspaces.push({
        id: uid('w'),
        name: nombre,
        icon: nombre.charAt(0).toUpperCase(),
        color: NW_COLORS[s.workspaces.length % NW_COLORS.length],
        type,
        channels: [],
        people: [],
        keywords: [...(NW_KW[type] ?? [])],
        time: [],
      });
    }
    s.pfWs = [];
  });
  if (n) toast(n === 1 ? 'Espacio creado ✳' : `${n} espacios creados ✳`);
  pfNext();
}

// pfEspaciosSaltar() = "Ahora no": no crea nada y sigue (se pueden crear después en Cuenta).
export function pfEspaciosSaltar(): void {
  setS((s) => {
    s.pfWs = [];
  });
  pfNext();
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
