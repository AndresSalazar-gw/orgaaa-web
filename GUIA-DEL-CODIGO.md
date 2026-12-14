# Guía del código de ORGAAA

Este archivo explica qué hace cada parte del código y qué concepto de programación web se usa en cada lugar. Dentro de los archivos, los comentarios `//` explican cada función y componente.

## Cómo está armada la app

1. **Next.js** arma una ruta por carpeta en `app/` (por ejemplo `app/(app)/hoy/page.tsx` es `/hoy`). Cada `page.tsx` solo dibuja una pantalla de `src/screens/`.
2. `src/chrome/Providers.tsx` arranca todo: lee lo guardado en `localStorage`, aplica `guard()` (sin sesión → bienvenida) y monta las capas globales (`Chrome.tsx`).
3. El estado guardado vive en `src/state/store.ts` (`S`). El de pantalla (toast, panel, modal, isla…) en `src/state/ui.ts`.
4. Cada pantalla es un **componente de React** que lee el estado con `useS(s => …)` y se vuelve a dibujar sola cuando ese pedazo cambia.
5. Cada botón llama una **acción** (`src/state/actions.ts` o el `actions.ts` de su pantalla), que cambia el estado con `setS(…)`.

```
clic → onClick → acción → setS(cambio) → se guarda en localStorage → React redibuja lo que cambió
```

## Conceptos y dónde están

| Concepto | Dónde verlo |
|---|---|
| Rutas con archivos (App Router de Next.js) | carpeta `app/` |
| Grupos de rutas y layouts compartidos | `app/(entry)/layout.tsx`, `app/(app)/layout.tsx` |
| Componentes y props | `src/components/*` (por ejemplo `<Sq k="wa" size="xs" />`) |
| TypeScript: tipos e interfaces | `src/state/types.ts` (`AppState`, `Task`, `Workspace`) |
| Estado global con un "store" y `useSyncExternalStore` | `src/state/createStore.ts` |
| Inmutabilidad con immer | `setS((s) => { s.tasks.push(t) })` en `src/state/*.ts` |
| Hooks: `useState`, `useEffect`, `useRef` | pantallas en `src/screens/*`, `src/chrome/Chrome.tsx` |
| Hook propio | `useNow()` en `src/lib/clock.ts` (redibuja cada segundo) |
| Estilos con StyleX (`stylex.create`, `stylex.props`) | todos los `.styles.ts` y componentes |
| Variables de diseño (tokens) | `src/styles/tokens.stylex.ts` (`colors.orange`) |
| Diseño responsive (media queries) | `MQ.phone` en `src/styles/media.stylex.ts` |
| Animaciones (`stylex.keyframes`) | cada `.styles.ts` (por ejemplo `cmIn` en `src/screens/orga/orga.styles.ts`) |
| Glassmorphism (`backdropFilter`) | `ui.glass` en `src/styles/ui.ts` |
| Arreglos: `map`, `filter`, `find`, `sort`, `some` | `vis()`, `openT()` en `src/lib/core.ts` |
| Formularios controlados y validación | `src/screens/entry/IniciarSesion.tsx`, `Registro.tsx` |
| Arrastrar y soltar (Drag and Drop) | `src/screens/daily/kanban.tsx` |
| `localStorage` y JSON | `src/state/store.ts` |
| Temporizadores (`setInterval`, `setTimeout`) | `src/chrome/Chrome.tsx`, `done()` y `sim()` en `src/state/actions.ts` |
| Promesas, `async/await` y `fetch` | `src/state/ai.ts`, `preguntarAClaude()` en `src/lib/voz.ts` |
| API en el servidor (Route Handler) | `app/api/orga/route.ts` |
| Expresiones regulares (regex) | `src/screens/orga/chat.ts` |
| Web Speech API (voz: oído y boca) | `src/lib/voz.ts` (`oir()`, `hablar()`, `responder()`) |
| SVG y dibujo con una librería (rough.js) | `src/lib/sketch.ts` y `src/components/sketch/` |
| Seguridad: React escapa el texto solo | todo JSX (nunca `dangerouslySetInnerHTML` con texto del usuario) |
| Lógica de negocio: clasificador por puntaje | `classify()` y `learn()` en `src/lib/core.ts` |
| Landing pública con scroll storytelling (`--q` en CSS, sin redibujar React) | `src/screens/landing/` (`hero.tsx`, `use-scroll.ts`, textos en `textos.ts`) |
| Lista de espera (zod, dedupe, honeypot, CSV) | `src/server/lista-espera/`, `app/api/lista-espera/route.ts` |
| Acceso cerrado (`ORGA_CORREOS_PERMITIDOS`) | `src/server/acceso.ts`, `exigirAcceso()` en `src/server/sesion.ts` |
| Pruebas automáticas | `tests/screens.test.tsx` (Vitest + Testing Library) |

## Reglas de StyleX que conviene saber

- Los estilos se escriben al lado del componente con `stylex.create({...})` y se aplican con `{...stylex.props(st.a, on && st.on)}`.
- No hay selectores descendientes (`.row .t`): cada elemento lleva su propio estilo. Para "cuando el padre tiene hover" se usa `stylex.when.ancestor(':hover')`.
- Las media queries van dentro de cada propiedad: `padding: { default: '24px', [MQ.phone]: '16px' }`.
- Un `stylex.keyframes()` tiene que declararse en el mismo archivo donde se usa.
- El único CSS global es `app/globals.css` (reset).

## Archivos por persona

Para que no choquen los cambios, cada persona trabaja en archivos distintos:

| Persona | Archivos |
|---|---|
| Andrés (flujo y funcionalidad) | `src/state/`, `src/lib/`, `src/screens/` |
| Chris (branding) | `src/styles/tokens.stylex.ts`, `src/screens/entry/entry.styles.ts` |
| John (branding) | logo (`src/components/Logo.tsx`), textos de la intro (`src/lib/data.ts`), carpeta `public/assets/` |
