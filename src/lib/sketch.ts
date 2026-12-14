'use client';
/* =========================================================
   ORGAAA · TACHONES (API PÚBLICA)
   Port de js/ de la versión sin React: sketch.js. Los helpers de ESTE archivo son sin React:
   reciben el elemento y dibujan (solo en el cliente, dentro de effects).
   Los componentes viven en @/components/sketch.

   ── Componentes (import { … } from '@/components/sketch') ──────────────
   Ink
     props: kind: 'under'|'strike'|'circle'|'box'|'boxcheck'
            k: string          (data-skk; semilla + clave de animación)
            color?: string     (data-skc; default '#EF7A35')
            as?: 'span'|'button'|'b'|'div'  (default 'span')
            xstyle?: StyleXStyles
            children?: ReactNode
     + el resto de attrs HTML (onClick, aria-label, type)
     Reemplaza: <span class="ink" data-sk data-skk data-skc>
                y también <button class="box" data-sk="box|boxcheck"> (libreta)
                y <b data-sk="circle"> (hoy de la semana)
     Call sites: views-entry claim; views-daily h1/strike/kanban/libreta/semana;
                 views-cuenta progreso strike y recap círculo.

   WelcomeScribble
     props: children  →  <b>ORG</b><span>AAA</span>  (el AAA; también envuelve <Logo/>)
     Reemplaza: $('.welcome .scrib') + welcomeScribble(). Lee S().brandOpt.

   BrandScribble
     sin props. Overlay absolute inset 0. Ponerlo dentro del lado de marca.
     Reemplaza: $('.brandside .bscrib') + brandScribble(). Lee S().brandOpt.
     La semilla de animación usa el pathname (antes location.hash del SPA).

   IntroArt
     props: k: 'chaos'|'apps'|'pick'|'track'|'done'|'splat'|'circle'
            color?: string   (data-c; splat/circle)
            seed?: number    (data-seed; splat)
            variant?: 'donemark'|'rdeco'  (tamaños de daily vacío y recap)
     Reemplaza: introArt()/introScribble()/drawArt(). chaos es SVG fijo;
                el resto se dibuja con rough.js.

   SkTabs
     props: activeKey: string
            children: botones con data-sktab="hoy"|"semana" (texto = semilla)
     Pone data-coach="tabs". Reemplaza: <div class="sktabs">…<span class="skline"> + skTabs().

   useSkTabs(containerRef, activeKey)
     Alternativa: el contenedor ya existe; busca [data-sktab=activeKey]
     y dibuja la línea. SkTabs lo usa por dentro.

   HandRing
     props: p: number (0–1, data-p) · done: number · total: number
     Reemplaza: <div class="handring" data-p> en views-cuenta progreso.

   BgTinta / BgManchas
     sin props. Ponerlos dentro de la capa de fondo (el div.mm de .fx).
     Reemplaza: bgTinta() / bgManchas() llamados desde render() según S.bg.

   ── Helpers de este archivo (import { … } from '@/lib/sketch') ─────────
   skSeed(k)          texto → semilla estable
   skSvg(w,h,x,y)     <svg> overlay (left/top); estilos de svg.sk en línea
   skDraw(svg,key,ms) anima stroke la PRIMERA vez por key (Set drawnSk)
   clearDrawn()       vacía drawnSk para volver a animar (tests / onboarding)
   rnd(seed)          PRNG con semilla
   blobD(...)         path de mancha orgánica
   inkBlob(...)       mancha de tinta + gotas + borde rough
   drawInk(el,kind,k,color)   trazo under/strike/circle/box/boxcheck
   drawArt(box)       ilustración según data-art / data-seed / data-c
   welcomeScribble(box, logo, opt)
   brandScribble(box, opt, hash?)
   skTabs(box, act, line)
   drawHandRing(el, p)
   drawBgTinta(box, w?, h?)
   drawBgManchas(box, w?, h?)
   roughRect(svgEl, w, h, seed)  rectángulo del spotlight (coachShow)
   clearSketch(el)    borra :scope > svg (antes de redibujar)

   Coach (js/ de la versión sin React: app.js coachShow):
     const svg = skSvg(w+16, h+16, -8, -8);
     roughRect(svg, w, h, coachI + 3);
     spot.appendChild(svg);
     skDraw(svg, 'coach' + coachI + Date.now(), 450);
   ========================================================= */
import rough from 'roughjs';

const NS = 'http://www.w3.org/2000/svg';
const ORANGE = '#EF7A35';
const WHITE = '#F5F5F7';

// Guarda qué trazos ya se animaron para no repetir la animación cada vez que se redibuja.
const drawnSk = new Set<string>();
// Última posición de la línea de pestañas (para deslizarla al cambiar).
let lastTab: { left: number; width: number } | null = null;

export type InkKind = 'under' | 'strike' | 'circle' | 'ovalo' | 'box' | 'boxcheck';
export type ArtKey = 'chaos' | 'apps' | 'pick' | 'track' | 'done' | 'splat' | 'circle';

// skSeed() convierte un texto en un número 'semilla': así el mismo tachón sale siempre igual.
export function skSeed(k: string) {
  let x = 7;
  for (const c of k) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return (x % 99999) + 1;
}

// skSvg() crea un <svg> vacío posicionado encima de un elemento.
export function skSvg(w: number, h: number, x: number, y: number) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('width', String(w));
  s.setAttribute('height', String(h));
  s.setAttribute('aria-hidden', 'true');
  s.style.position = 'absolute';
  s.style.pointerEvents = 'none';
  s.style.overflow = 'visible';
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  return s;
}

// skDraw() anima el trazo como si se dibujara (solo la primera vez por clave).
export function skDraw(svg: SVGSVGElement, key: string, ms?: number) {
  if (drawnSk.has(key)) return;
  drawnSk.add(key);
  // Menos movimiento pedido en el sistema: el trazo aparece hecho, sin animarse.
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  svg.querySelectorAll('path').forEach((p) => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = String(L);
    p.style.strokeDashoffset = String(L);
    p.getBoundingClientRect();
    p.style.transition = `stroke-dashoffset ${ms || 420}ms cubic-bezier(.4,.1,.3,1)`;
    requestAnimationFrame(() => {
      p.style.strokeDashoffset = '0';
    });
  });
}

// clearDrawn() vacía el Set de animaciones para que el próximo skDraw vuelva a dibujar.
export function clearDrawn() {
  drawnSk.clear();
}

// clearSketch() saca los svg hijos directos (React redibuja encima).
export function clearSketch(el: Element) {
  el.querySelectorAll(':scope > svg').forEach((s) => s.remove());
}

// rnd() generador de números al azar con semilla (misma secuencia para la misma semilla).
export function rnd(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// blobD() crea el contorno de una mancha: puntos con radio irregular, unidos con curvas Bézier.
export function blobD(cx: number, cy: number, rx: number, ry: number, seed: number, n = 13, wob = 0.32) {
  const r = rnd(seed);
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 - wob / 2 + r() * wob;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d + 'Z';
}

// inkBlob() = mancha de tinta completa: cuerpo + gotitas salpicadas + borde dibujado a mano.
export function inkBlob(
  svg: SVGSVGElement,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  color = ORANGE,
  drops = 7,
) {
  const g = document.createElementNS(NS, 'g');
  const r = rnd(seed + 99);
  const add = (d: string) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', color);
    g.appendChild(p);
  };
  add(blobD(cx, cy, rx, ry, seed, 14, 0.34));
  for (let i = 0; i < drops; i++) {
    const a = r() * Math.PI * 2;
    if (Math.sin(a) > 0.35) continue;
    const dist = 1.08 + r() * 0.35;
    const s = 3 + r() * Math.min(rx, ry) * 0.07;
    add(blobD(cx + Math.cos(a) * rx * dist, cy + Math.sin(a) * ry * dist, s, s * (0.7 + r() * 0.5), seed + 10 + i, 7, 0.5));
  }
  // Animación blobin (antes clase CSS): escala 0.6 → 1.
  g.style.transformOrigin = 'center';
  g.style.transformBox = 'fill-box';
  if (typeof g.animate === 'function') {
    g.animate(
      [
        { transform: 'scale(0.6)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 700, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.15)', fill: 'both' },
    );
  }
  svg.appendChild(g);
  svg.appendChild(
    rough.svg(svg).path(blobD(cx, cy, rx * 1.02, ry * 1.02, seed, 14, 0.34), {
      stroke: color,
      strokeWidth: 2,
      roughness: 2.2,
      seed,
    }),
  );
  return g;
}

// drawInk() dibuja el trazo de un elemento (under / strike / circle / box / boxcheck).
export function drawInk(el: HTMLElement, type: InkKind, key: string, color = ORANGE) {
  const seed = skSeed(key);
  const w = Math.max(10, el.offsetWidth);
  const h = el.offsetHeight;
  if (!w || !h) return;
  const cs = getComputedStyle(el);
  if (cs.position === 'static') el.style.position = 'relative';
  const o = { stroke: color, seed };
  let svg: SVGSVGElement | undefined;
  const rc = (s: SVGSVGElement) => rough.svg(s);
  switch (type) {
    case 'under': {
      svg = skSvg(w + 10, 16, -5, h - 7);
      svg.appendChild(rc(svg).line(4, 8, w + 6, 6, { ...o, strokeWidth: 3, roughness: 1.6, bowing: 1.8 }));
      break;
    }
    case 'strike': {
      svg = skSvg(w + 12, h, -6, 0);
      const n = Math.max(2, Math.round(w / 34));
      const pts: [number, number][] = [];
      for (let i = 0; i <= n; i++) pts.push([6 + (i * w) / n, h * 0.52 + (i % 2 ? -1 : 1) * h * 0.16]);
      svg.appendChild(rc(svg).curve(pts, { ...o, strokeWidth: 2.6, roughness: 1.3, bowing: 1 }));
      svg.appendChild(rc(svg).line(4, h * 0.55, w + 8, h * 0.45, { ...o, strokeWidth: 2, roughness: 1.8 }));
      break;
    }
    case 'circle': {
      svg = skSvg(w + 34, h + 26, -17, -13);
      svg.appendChild(rc(svg).ellipse((w + 34) / 2, (h + 26) / 2, w + 26, h + 18, { ...o, strokeWidth: 4, roughness: 2.2 }));
      break;
    }
    // ovalo: como circle pero ceñido a los costados (casi no sobresale de la caja).
    // Sirve cerca del borde de la pantalla, por ejemplo el "NUEVO." del login en celular.
    case 'ovalo': {
      svg = skSvg(w + 12, h + 26, -6, -13);
      svg.appendChild(rc(svg).ellipse((w + 12) / 2, (h + 26) / 2, w + 4, h + 18, { ...o, strokeWidth: 4, roughness: 2.2 }));
      break;
    }
    case 'box':
    case 'boxcheck': {
      svg = skSvg(w + 4, h + 4, -2, -2);
      svg.appendChild(rc(svg).rectangle(2, 2, w, h, { ...o, strokeWidth: 1.8, roughness: 1.4 }));
      if (type === 'boxcheck') {
        svg.appendChild(
          rc(svg).linearPath(
            [
              [3, h * 0.5],
              [w * 0.42, h - 1],
              [w + 6, -6],
            ],
            { stroke: '#c0392b', seed, strokeWidth: 2.6, roughness: 1.2 },
          ),
        );
      }
      break;
    }
    default: {
      const _n: never = type;
      return _n;
    }
  }
  el.appendChild(svg);
  skDraw(svg, key, type === 'circle' ? 650 : type === 'strike' ? 380 : 420);
}

// skTabs() mueve el subrayado a mano de las pestañas Hoy | Semana.
export function skTabs(box: HTMLElement, act: HTMLElement, line: HTMLElement) {
  const to = { left: act.offsetLeft + 8, width: Math.max(12, act.offsetWidth - 16) };
  const from = lastTab || to;
  line.style.transition = 'none';
  line.style.left = from.left + 'px';
  line.style.width = from.width + 'px';
  const svg = skSvg(to.width + 8, 12, -4, 0);
  svg.appendChild(
    rough.svg(svg).line(4, 6, to.width + 4, 5, {
      stroke: ORANGE,
      strokeWidth: 2.8,
      roughness: 1.85,
      bowing: 1.8,
      seed: skSeed(act.textContent || ''),
    }),
  );
  line.replaceChildren(svg);
  if (!lastTab) skDraw(svg, 'tab-first', 420);
  line.getBoundingClientRect();
  line.style.transition = 'left 220ms ease,width 220ms ease';
  line.style.left = to.left + 'px';
  line.style.width = to.width + 'px';
  lastTab = to;
}

// welcomeScribble() dibuja el círculo a mano alrededor del AAA según la vista (a = Noche naranja, b = Naranja negro).
export function welcomeScribble(box: HTMLElement, lg: HTMLElement, o: string) {
  const W = lg.offsetWidth;
  const H = lg.offsetHeight;
  // El AAA es el <span> al lado de <b>ORG</b> (también si Logo envuelve todo en un span).
  const aaa = (lg.querySelector('b + span') || lg.querySelector('span span') || lg.querySelector('span')) as HTMLElement | null;
  if (!W || !H || !aaa) return;
  const ax = aaa.offsetLeft;
  const aw = aaa.offsetWidth;
  const pad = 60;
  const svg = skSvg(W + pad * 2, H + pad * 2, -pad, -pad);
  const rc = rough.svg(svg);
  const seed = 7;
  // (La mancha de tinta detrás de todo el logo era del tema "Manchón", que se quitó.)
  svg.appendChild(
    rc.ellipse(pad + ax + aw / 2, pad + H / 2, aw + 44, H + 26, {
      stroke: o === 'b' ? '#111' : ORANGE,
      strokeWidth: 4,
      roughness: 2.1,
      bowing: 1.4,
      seed,
    }),
  );
  box.appendChild(svg);
  skDraw(svg, 'welcome-' + o, 900);
}

// brandScribble() dibuja la mancha del lado de marca en login y registro.
export function brandScribble(box: HTMLElement, o: string, hash = '') {
  const W = box.offsetWidth;
  const H = box.offsetHeight;
  if (!W || !H) return;
  const svg = skSvg(W, H, 0, 0);
  const rc = rough.svg(svg);
  if (o === 'a') {
    svg.appendChild(
      rc.ellipse(W * 0.7, H * 0.22, W * 0.42, W * 0.42, {
        stroke: ORANGE,
        strokeWidth: 3,
        roughness: 2.3,
        seed: 5,
      }),
    );
  }
  if (o === 'b') {
    const g = rc.ellipse(W * 0.8, H * 0.24, W * 0.7, W * 0.62, {
      fill: '#111',
      fillStyle: 'hachure',
      hachureGap: 10,
      hachureAngle: -38,
      fillWeight: 2,
      stroke: 'none',
      roughness: 2.6,
      seed: 9,
    });
    g.style.opacity = '.08';
    svg.appendChild(g);
  }
  box.appendChild(svg);
  if (o === 'a') skDraw(svg, 'bs-' + o + hash, 900);
}

// txt() escribe una palabra a mano (Caveat) dentro del svg de la intro.
function artText(svg: SVGSVGElement, x: number, y: number, s: string, size: number, col: string, op = 1) {
  const t = document.createElementNS(NS, 'text');
  t.setAttribute('x', String(x));
  t.setAttribute('y', String(y));
  t.setAttribute('fill', col);
  t.setAttribute('font-family', "var(--font-hand), Caveat, cursive");
  t.setAttribute('font-size', String(size));
  t.setAttribute('opacity', String(op));
  t.textContent = s;
  svg.appendChild(t);
  return t;
}

// drawArt() dibuja cada ilustración según data-art: apps, pick, track, done, splat, circle.
export function drawArt(box: HTMLElement) {
  const k = box.dataset.art || '';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 300 300');
  svg.setAttribute('aria-hidden', 'true');
  const rc = rough.svg(svg);
  const W = WHITE;
  const O = ORANGE;
  switch (k) {
    case 'apps': {
      (
        [
          [24, 58, 'WhatsApp'],
          [14, 128, 'Slack'],
          [28, 198, 'Calendar'],
        ] as const
      ).forEach(([x, y, n], i) => {
        svg.appendChild(rc.rectangle(x, y, 96, 46, { stroke: W, strokeWidth: 1.8, roughness: 1.6, seed: 4 + i }));
        svg.appendChild(
          rc.line(x + 12, y + 18, x + 70 - i * 10, y + 18, { stroke: W, strokeWidth: 2, roughness: 1.2, seed: 8 + i }),
        );
        svg.appendChild(rc.line(x + 12, y + 30, x + 50, y + 30, { stroke: W, strokeWidth: 2, roughness: 1.2, seed: 12 + i }));
        artText(svg, x + 2, y - 6, n, 17, W, 0.55);
        svg.appendChild(
          rc.curve(
            [
              [x + 100, y + 23],
              [170, y + 23 + (150 - y - 23) * 0.4],
              [200, 150],
            ],
            { stroke: O, strokeWidth: 2.2, roughness: 1.4, seed: 20 + i },
          ),
        );
      });
      inkBlob(svg, 236, 150, 40, 38, 31, O, 6);
      const st = artText(svg, 220, 166, '✳', 44, '#111');
      st.setAttribute('font-family', "var(--font-geist), Geist, sans-serif");
      break;
    }
    case 'pick': {
      (
        [
          ['Cotización Ruiz', 1],
          ['Leer cap. 4', 0.35],
          ['Comprar tinta', 0.35],
        ] as const
      ).forEach(([s, op], i) => {
        artText(svg, 78, 104 + i * 66, s, 34, W, op);
        if (i) {
          svg.appendChild(
            rc.line(78, 96 + i * 66, 78 + s.length * 12.5, 92 + i * 66, {
              stroke: W,
              strokeWidth: 1.6,
              roughness: 1.8,
              seed: 40 + i,
            }),
          );
        }
      });
      svg.appendChild(rc.ellipse(158, 94, 210, 62, { stroke: O, strokeWidth: 3.4, roughness: 2.2, seed: 44 }));
      artText(svg, 26, 112, '1', 64, O);
      svg.appendChild(
        rc.curve(
          [
            [250, 160],
            [268, 128],
            [252, 108],
          ],
          { stroke: O, strokeWidth: 2.2, roughness: 1.4, seed: 46 },
        ),
      );
      break;
    }
    case 'track': {
      [0, 1, 2, 3].forEach((i) => {
        const y = 50 + i * 54;
        const done = i < 3;
        svg.appendChild(rc.rectangle(48, y, 26, 26, { stroke: W, strokeWidth: 1.8, roughness: 1.5, seed: 60 + i }));
        svg.appendChild(
          rc.line(92, y + 13, 92 + 140 - i * 22, y + 13, { stroke: W, strokeWidth: 3, roughness: 1, seed: 64 + i }),
        );
        if (done) {
          svg.appendChild(
            rc.linearPath(
              [
                [50, y + 13],
                [60, y + 26],
                [82, y - 8],
              ],
              { stroke: O, strokeWidth: 3, roughness: 1.2, seed: 68 + i },
            ),
          );
          svg.appendChild(
            rc.line(86, y + 16, 92 + 150 - i * 22, y + 10, {
              stroke: O,
              strokeWidth: 2.4,
              roughness: 1.8,
              seed: 72 + i,
            }),
          );
        }
      });
      artText(svg, 150, 280, 'todooo ✳', 30, O);
      break;
    }
    case 'done': {
      inkBlob(svg, 150, 150, 112, 98, 41, O, 5);
      svg.appendChild(
        rc.linearPath(
          [
            [88, 154],
            [134, 206],
            [222, 92],
          ],
          { stroke: '#111', strokeWidth: 13, roughness: 1.3, seed: 42 },
        ),
      );
      break;
    }
    case 'splat': {
      inkBlob(svg, 150, 150, 110, 96, +(box.dataset.seed || 7), box.dataset.c || O, 6);
      break;
    }
    case 'circle': {
      svg.appendChild(
        rc.ellipse(150, 150, 270, 200, { stroke: box.dataset.c || O, strokeWidth: 5, roughness: 2.4, seed: 8 }),
      );
      break;
    }
    case 'chaos':
      return;
    default:
      return;
  }
  box.appendChild(svg);
  // Clave estable: React puede redibujar; la animación solo corre la primera vez.
  skDraw(svg, 'art-' + k + (box.dataset.seed || '') + (box.dataset.c || ''), k === 'done' ? 700 : 1200);
  svg.querySelectorAll('path').forEach((p, i) => {
    p.style.transitionDelay = i * 40 + 'ms';
  });
}

// drawBgManchas() pinta las manchas de tinta naranja del fondo 'Manchas'.
export function drawBgManchas(box: HTMLElement, W = typeof window !== 'undefined' ? window.innerWidth : 0, H = typeof window !== 'undefined' ? window.innerHeight : 0) {
  if (!W || !H) return null;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('aria-hidden', 'true');
  inkBlob(svg, W * 0.97, H * 0.02, W * 0.2, H * 0.28, 5, ORANGE, 5);
  inkBlob(svg, W * 0.02, H * 1.0, W * 0.18, H * 0.24, 17, '#C4521A', 4);
  inkBlob(svg, W * 0.62, H * 0.98, W * 0.08, H * 0.1, 23, ORANGE, 3);
  box.appendChild(svg);
  return svg;
}

// drawHandRing() anillo de progreso a mano (rough.arc) para 'Tu progreso'.
export function drawHandRing(el: HTMLElement, p: number) {
  const pct = Math.max(0.02, Math.min(1, p || 0));
  const S0 = el.offsetWidth;
  if (!S0) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${S0} ${S0}`);
  svg.setAttribute('aria-hidden', 'true');
  const rc = rough.svg(svg);
  const c = S0 / 2;
  const r = S0 * 0.84;
  svg.appendChild(rc.ellipse(c, c, r, r, { stroke: 'rgba(255,255,255,.18)', strokeWidth: 2, roughness: 1.6, seed: 3 }));
  svg.appendChild(
    rc.arc(c, c, r, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, false, {
      stroke: ORANGE,
      strokeWidth: 7,
      roughness: 1.8,
      seed: 5,
    }),
  );
  el.prepend(svg);
  skDraw(svg, 'hr-' + pct, 900);
  return svg;
}

// drawBgTinta() fondo 'Tinta': un zigzag naranja suave que llena el recuadro W×H que recibe.
export function drawBgTinta(box: HTMLElement, W = typeof window !== 'undefined' ? window.innerWidth : 0, H = typeof window !== 'undefined' ? window.innerHeight : 0) {
  if (!W || !H) return null;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('aria-hidden', 'true');
  const rc = rough.svg(svg);
  const o = { stroke: ORANGE, strokeWidth: 2.4, roughness: 2.2 };
  // Un solo zigzag, dentro del recuadro chico de arriba a la derecha (zona vacía, encima del contenido).
  // Antes había además un círculo y dos trazos abajo que cruzaban títulos, campos y tarjetas.
  const paso = Math.min(24, (W - 8) / 8);
  const zz: [number, number][] = [];
  for (let i = 0; i < 9; i++) zz.push([4 + i * paso, 6 + (i % 2 ? H - 12 : 0)]);
  svg.appendChild(rc.curve(zz, { ...o, seed: 2 }));
  box.appendChild(svg);
  return svg;
}

// roughRect() rectángulo a mano del spotlight del tutorial (coachShow).
export function roughRect(svgEl: SVGSVGElement, w: number, h: number, seed: number) {
  svgEl.appendChild(
    rough.svg(svgEl).rectangle(8, 8, w, h, { stroke: ORANGE, strokeWidth: 2.6, roughness: 1.8, seed }),
  );
  return svgEl;
}
