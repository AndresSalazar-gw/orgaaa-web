# ORGAAA · Web

ORGAAA junta los pendientes que te llegan por WhatsApp, Slack, Google Calendar y Notion, los ordena con IA y te dice **cómo empezar** cada uno.

Este repo tiene el prototipo funcional de la versión web, hecho con **Next.js + React + TypeScript + StyleX**.

## Cómo correrlo

```bash
npm install
npm run dev        # abre http://localhost:3000
```

- `npm run build` compila para producción · `npm start` sirve lo compilado.
- `npm run typecheck` revisa los tipos · `npm test` monta todas las pantallas y falla si alguna explota.
- Los datos se guardan en `localStorage` (clave `orgaaa_web_v1`). Para empezar de cero: **Cuenta → Reiniciar demo** o **☰ Pantallas → Empezar desde cero**.
- Hey Orga habla con Claude desde el servidor (`app/api/orga/route.ts`). Creá un archivo `.env.local` con `ANTHROPIC_API_KEY=...` para probarlo en local. Sin clave, Orga responde con su cerebro de respaldo (palabras clave).

## Para entender el código

Leé `GUIA-DEL-CODIGO.md`: explica cómo funciona la app y qué concepto se usa en cada archivo. Cada función y componente tiene un comentario `//` que dice qué hace.

## Estructura

```
app/                      rutas de Next.js (una carpeta = una pantalla)
  layout.tsx              fuentes, íconos, metadatos y <Providers>
  globals.css             reset mínimo + directiva @stylex
  (entry)/…               bienvenida, iniciar-sesion, registro, google, intro, crear-perfil
  (app)/…                 hoy, semana, orga, cuenta, resumen, progreso, conexiones, widgets, plan, recap, nuevo-workspace
  api/orga/route.ts       cerebro de Hey Orga en el servidor (Claude)
src/
  state/                  estado guardado (store.ts), estado de pantalla (ui.ts), acciones, IA
  lib/                    datos de ejemplo, utilidades, rutas, íconos, voz, tachones (rough.js)
  styles/                 tokens.stylex.ts ← branding cambia SOLO esto · media.stylex.ts · ui.ts (botones, chips…)
  components/             piezas chicas: Logo, Sq, Av, Ring, Chk… y sketch/ (tachones)
  chrome/                 barra lateral, fondo, isla, toast, panel, modal, tutorial
  screens/                entry/ · daily/ · orga/ · cuenta/
public/                   íconos y manifest (web app instalable)
tests/                    prueba de humo de todas las pantallas
```

## Flujo

```
Bienvenida
├── Iniciar sesión ─────────────────────────────► Daily
└── Registrarte → Google → Intro (4) → Crear perfil (4) → Daily

App (barra lateral en escritorio, barra inferior en celular)
├── Daily ── Hoy | Semana · vistas Tarjetas / Kanban / Libreta
├── Hey Orga (⌘K · ⌘J prende el micrófono)
└── Cuenta ── perfil y workspaces · Resumen diario · Tu progreso · Tu Recap
              · Conexiones · Widgets · Tu plan · + Nuevo workspace
```

Cada pantalla tiene su ruta: `/bienvenida`, `/hoy`, `/semana`, `/orga`, `/cuenta`, `/resumen`, `/progreso`, `/recap`, `/conexiones`, `/widgets`, `/plan`, `/nuevo-workspace`. Los links viejos con `#` (por ejemplo `/#hoy`) siguen funcionando.

## Cómo decide Orga el workspace

**Con IA (mensajes de WhatsApp con cuenta real):** el modelo recibe, de cada workspace activo, su nombre, tipo, "¿De qué se trata?" y sus últimas 5 tareas como ejemplos, más las 10 correcciones más recientes de la persona (cada vez que movés una tarea a otro workspace, o la sacás de uno, queda en `task_events` como `meta.correccion`). Las correcciones mandan. Ver `src/server/ia/prompt.ts`.

**Sin IA (demo y respaldo):** suma señales de cada workspace (`classify()` en `src/lib/core.ts`). Las reglas quedan para uso interno: ya no se le preguntan a la persona al crear el workspace.

| Señal | Peso |
|---|---|
| Canal o chat de origen | 3 |
| Persona que lo pide | 2 |
| Palabra clave | 1 |

- 3 o más: asigna solo.
- 1 o 2: asigna y deja corregir.
- 0: queda sin workspace (se ve en "Todo" como cualquier tarea); en el panel de la tarea el workspace es una sugerencia opcional.
- Cuando corregís, Orga agrega esa persona o canal a las reglas (`learn()`).

## Qué es real y qué es demo

| Parte | Estado |
|---|---|
| Flujo, pantallas, workspaces, kanban, foco de 10 min | Funciona |
| Tareas, workspaces y perfil | Sin sesión: demo en `localStorage`. Con sesión de Clerk: se guardan en la base (Neon) y se sincronizan entre dispositivos (`src/state/sync.ts`, `/api/estado`, `/api/cambios`); cada acción deja su fila en `task_events` |
| Hey Orga | Real con `ANTHROPIC_API_KEY` en el servidor; si no, respuestas de respaldo |
| Consejos y "Reordenar" con IA | Real solo dentro de Claude; afuera usa respuestas de ejemplo |
| WhatsApp de entrada (Twilio) | Real con cuenta: lo que reenviás a Orga aparece en "Te escribieron". Orga nunca responde por WhatsApp |
| Orga inteligente (IA) | Real con `OPENAI_API_KEY`: cada mensaje de WhatsApp se procesa en segundo plano (audio → transcripción, foto → visión, texto) y crea sus tareas solo; Hoy muestra un banner para corregirlas. Modelos y precios en `src/server/ia/config.ts`. `ORGA_IA=off` la apaga y `ORGA_IA_LIMITE_DIARIO` (por defecto 100) limita los mensajes por persona por día; si falla, queda "→ tarea" a mano. El costo de cada llamada queda en la tabla `ai_usage` |
| Conexiones (Calendar, Slack, Notion) | Simuladas; muestran la pantalla de permisos |
| Login y registro | Simulados, sin servidor |

## Publicar en Netlify

1. En Netlify: **Add new site → Import from GitHub** y elegí este repo. Netlify detecta Next.js solo (`netlify.toml` ya trae el comando de build).
2. En **Site settings → Environment variables** agregá `ANTHROPIC_API_KEY`.
3. Cada push a `main` se publica solo.

## Trabajo en equipo

Cada integrante trabaja en una rama, hace commit y abre un pull request:

```bash
git pull
git checkout -b nombre/cambio
# … cambios …
npm run typecheck && npm test
git add .
git commit -m "Describe el cambio"
git push -u origin nombre/cambio
```
