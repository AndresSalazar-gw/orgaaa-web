'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { COACH, coachEnd, coachNext, visibleCoach } from '@/chrome/coach';
import { clearSketch, roughRect, skDraw, skSvg } from '@/lib/sketch';
import { setUI, toast, useUI } from '@/state/ui';
import { colors } from '@/styles/tokens.stylex';
import { ui } from '@/styles/ui';

const pop = stylex.keyframes({
  from: {
    opacity: 0,
    transform: 'scale(0.96) translateY(10px)',
  },
});

const st = stylex.create({
  // .coach
  coach: {
    position: 'fixed',
    inset: 0,
    zIndex: 85,
    display: 'none',
  },
  // .coach.on
  on: {
    display: 'block',
  },
  // .coach .spot
  spot: {
    position: 'fixed',
    borderRadius: '22px',
    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.72)',
    transition: 'all 0.35s cubic-bezier(0.2, 0.9, 0.25, 1)',
  },
  // .ctip
  tip: {
    position: 'fixed',
    padding: '18px',
    borderRadius: '22px',
    backgroundImage: 'linear-gradient(155deg, rgba(44, 44, 48, 0.97), rgba(18, 18, 20, 0.98))',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.14)',
    boxShadow: '0 30px 60px -20px rgba(0, 0, 0, 0.8)',
    animationName: pop,
    animationDuration: '0.3s',
    animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1.2)',
  },
  // .ctip b
  title: {
    display: 'block',
    fontSize: '20px',
    fontWeight: 500,
    letterSpacing: '-0.03em',
    marginTop: '6px',
  },
  // .ctip p
  text: {
    fontSize: '14px',
    color: colors.mu,
    marginTop: '6px',
    lineHeight: 1.4,
  },
  // .cbtns
  btns: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '16px',
  },
  // .cbtns .wbtn
  next: {
    padding: '11px 18px',
    fontSize: '14px',
  },
  // .skip
  skip: {
    fontSize: '14px',
    color: { default: colors.mu, ':hover': '#fff' },
  },
});

type Geom = {
  left: number;
  top: number;
  w: number;
  h: number;
  tipLeft: number;
  tipW: number;
  below: boolean;
  tipEdge: number;
  title: string;
  text: string;
  n: number;
  total: number;
  seed: number;
};

// firstVisible() salta pasos cuyo elemento no está en pantalla.
function firstVisible(from: number) {
  let i = from;
  while (i < COACH.length && !visibleCoach(COACH[i][0])) i++;
  return i;
}

// measure() calcula el hueco y la tarjeta a partir del getBoundingClientRect del elemento.
function measure(i: number): Geom | null {
  const step = COACH[i];
  if (!step) return null;
  const el = visibleCoach(step[0]);
  if (!el) return null;
  el.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
  const r = el.getBoundingClientRect();
  const pad = 8;
  const total = COACH.filter((c) => visibleCoach(c[0])).length;
  const n = COACH.slice(0, i + 1).filter((c) => visibleCoach(c[0])).length;
  const below = r.bottom + 190 < window.innerHeight;
  const tw = Math.min(320, window.innerWidth - 32);
  const left = Math.max(16, Math.min(window.innerWidth - tw - 16, r.left));
  return {
    left: r.left - pad,
    top: r.top - pad,
    w: r.width + pad * 2,
    h: r.height + pad * 2,
    tipLeft: left,
    tipW: tw,
    below,
    tipEdge: below ? r.bottom + 18 : window.innerHeight - r.top + 18,
    title: step[1],
    text: step[2],
    n,
    total,
    seed: i + 3,
  };
}

// Coach() dibuja el paso actual: un hueco iluminado y una tarjeta con el texto.
export default function Coach() {
  const coachI = useUI((u) => u.coachI);
  const [geom, setGeom] = useState<Geom | null>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const wasOff = useRef(true);

  useLayoutEffect(() => {
    if (coachI < 0) {
      wasOff.current = true;
      setGeom(null);
      return;
    }
    const delay = wasOff.current ? 350 : 0;
    wasOff.current = false;
    const t = window.setTimeout(() => {
      const i = firstVisible(coachI);
      if (i >= COACH.length) {
        coachEnd();
        toast('Listo. A ordenaaar ✳');
        return;
      }
      if (i !== coachI) {
        setUI((u) => {
          u.coachI = i;
        });
        return;
      }
      setGeom(measure(i));
    }, delay);
    return () => clearTimeout(t);
  }, [coachI]);

  useEffect(() => {
    if (coachI < 0) return;
    const onResize = () => {
      const i = firstVisible(coachI);
      if (i >= COACH.length || i !== coachI) return;
      setGeom(measure(i));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [coachI]);

  useLayoutEffect(() => {
    const spot = spotRef.current;
    if (!spot || !geom) return;
    clearSketch(spot);
    const svg = skSvg(geom.w + 16, geom.h + 16, -8, -8);
    roughRect(svg, geom.w, geom.h, geom.seed);
    spot.appendChild(svg);
    skDraw(svg, 'coach' + geom.seed + Date.now(), 450);
  }, [geom]);

  return (
    <div {...stylex.props(st.coach, geom && st.on)}>
      {geom ? (
        <>
          <div
            ref={spotRef}
            {...stylex.props(st.spot)}
            style={{ left: geom.left, top: geom.top, width: geom.w, height: geom.h }}
          />
          <div
            {...stylex.props(st.tip)}
            style={
              geom.below
                ? { left: geom.tipLeft, width: geom.tipW, top: geom.tipEdge }
                : { left: geom.tipLeft, width: geom.tipW, bottom: geom.tipEdge }
            }
          >
            <span {...stylex.props(ui.label)}>
              {geom.n} de {geom.total}
            </span>
            <b {...stylex.props(st.title)}>{geom.title}</b>
            <p {...stylex.props(st.text)}>{geom.text}</p>
            <div {...stylex.props(st.btns)}>
              <button type="button" {...stylex.props(st.skip)} onClick={coachEnd}>
                Saltar
              </button>
              <button type="button" {...stylex.props(ui.wbtn, st.next)} onClick={coachNext}>
                {geom.n === geom.total ? 'Empezar' : 'Siguiente'}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
