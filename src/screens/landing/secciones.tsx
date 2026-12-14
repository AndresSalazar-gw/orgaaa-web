'use client';
/* =========================================================
   ORGAAA · LANDING · SECCIONES 2 a 7
   Cómo funciona · Orga inteligente · Aprende de tu ritmo · En todas partes · Teams · Planes.
   Cada bloque aparece al entrar en pantalla (Aparece) y los garabatos se dibujan al verse (Trazo).
   ========================================================= */
import { useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { MQ } from '@/styles/media.stylex';
import { colors, fonts } from '@/styles/tokens.stylex';
import { Aparece, Trazo } from './aparece';
import { st as base } from './landing.styles';
import { INTELIGENTE, PASOS, PLANES, RITMO } from './textos';
import { useVisible } from './use-scroll';

const onda = stylex.keyframes({
  '0%, 100%': { transform: 'scaleY(0.4)' },
  '50%': { transform: 'scaleY(1)' },
});

const st = stylex.create({
  /* ——— Cómo funciona ——— */
  como: {
    marginTop: '40px',
    display: 'grid',
    gridTemplateColumns: { default: '1fr', [MQ.desk]: '1fr 1fr' },
    gap: { default: '36px', [MQ.desk]: '64px' },
    alignItems: 'center',
  },
  pasos: {
    display: 'grid',
    gap: '26px',
    listStyle: 'none',
  },
  paso: {
    display: 'grid',
    gridTemplateColumns: '44px 1fr',
    gap: '14px',
    alignItems: 'start',
  },
  num: {
    width: '44px',
    height: '44px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    fontFamily: fonts.cond,
    fontVariationSettings: fonts.condVariation,
    fontWeight: 800,
    fontSize: '24px',
    color: '#111',
    backgroundColor: colors.orange,
  },
  pasoT: {
    fontSize: '19px',
    fontWeight: 600,
    letterSpacing: '-0.02em',
    lineHeight: 1.25,
  },
  pasoP: {
    marginTop: '6px',
    fontSize: '15.5px',
    lineHeight: 1.5,
    color: colors.mu,
  },
  // Teléfono con el chat de WhatsApp.
  tel: {
    position: 'relative',
    maxWidth: '360px',
    width: '100%',
    marginLeft: 'auto',
    marginRight: 'auto',
    borderRadius: '34px',
    paddingTop: '18px',
    paddingBottom: '18px',
    paddingLeft: '14px',
    paddingRight: '14px',
    backgroundColor: '#0b141a',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    boxShadow: '0 40px 80px -40px rgba(0, 0, 0, 0.9)',
  },
  telTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    paddingBottom: '12px',
    marginBottom: '12px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  av: {
    width: '34px',
    height: '34px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    backgroundColor: colors.orange,
    color: '#111',
    fontFamily: fonts.cond,
    fontWeight: 800,
    fontSize: '18px',
  },
  telNombre: { fontSize: '15px', fontWeight: 600 },
  telEstado: { fontSize: '12px', color: colors.mu },
  chat: { display: 'grid', gap: '8px' },
  burbuja: {
    justifySelf: 'end',
    maxWidth: '82%',
    paddingTop: '8px',
    paddingBottom: '8px',
    paddingLeft: '12px',
    paddingRight: '12px',
    borderRadius: '14px',
    borderBottomRightRadius: '4px',
    backgroundColor: '#005c4b',
    fontSize: '14.5px',
    lineHeight: 1.35,
  },
  burbujaOrga: {
    justifySelf: 'start',
    borderBottomRightRadius: '14px',
    borderBottomLeftRadius: '4px',
    backgroundColor: '#202c33',
  },
  audio: { display: 'flex', alignItems: 'center', gap: '3px', height: '22px' },
  barra: {
    width: '3px',
    borderRadius: '2px',
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    animationName: { default: onda, [MQ.motion]: 'none' },
    animationDuration: '1.1s',
    animationIterationCount: 'infinite',
    animationTimingFunction: 'ease-in-out',
  },
  foto: {
    width: '170px',
    height: '96px',
    borderRadius: '10px',
    backgroundColor: '#e9efe9',
    backgroundImage:
      'linear-gradient(transparent 28px, rgba(29, 42, 74, 0.55) 28px, rgba(29, 42, 74, 0.55) 30px, transparent 30px, transparent 52px, rgba(29, 42, 74, 0.45) 52px, rgba(29, 42, 74, 0.45) 54px, transparent 54px)',
    backgroundSize: '100% 100%',
  },
  hora: { display: 'block', textAlign: 'right', fontSize: '10.5px', color: 'rgba(255, 255, 255, 0.5)', marginTop: '2px' },
  // Lo que aparece en la app.
  app: { marginTop: '14px', display: 'grid', gap: '6px' },
  fila: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    paddingTop: '10px',
    paddingBottom: '10px',
    paddingLeft: '12px',
    paddingRight: '12px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    fontSize: '14px',
  },
  punto: { width: '16px', height: '16px', borderRadius: '50%', borderWidth: '2px', borderStyle: 'solid', flexShrink: 0 },
  filaMeta: { marginLeft: 'auto', fontSize: '12px', color: colors.mu, whiteSpace: 'nowrap' },

  /* ——— Inteligente ——— */
  grid4: {
    marginTop: '40px',
    display: 'grid',
    gridTemplateColumns: { default: '1fr', '@media (min-width: 560px)': '1fr 1fr' },
    gap: '14px',
  },
  ico: {
    width: '44px',
    height: '44px',
    borderRadius: '14px',
    display: 'grid',
    placeItems: 'center',
    color: colors.orange,
    backgroundColor: 'rgba(239, 122, 53, 0.12)',
    marginBottom: '18px',
  },
  cardT: { fontSize: '20px', fontWeight: 600, letterSpacing: '-0.02em' },
  cardP: { marginTop: '8px', fontSize: '15.5px', lineHeight: 1.5, color: colors.mu },

  /* ——— Ritmo ——— */
  ritmo: {
    marginTop: '40px',
    display: 'grid',
    gridTemplateColumns: { default: '1fr', [MQ.desk]: '1.2fr 1fr' },
    gap: '28px',
    alignItems: 'end',
  },
  barras: {
    position: 'relative',
    height: '200px',
    display: 'flex',
    alignItems: 'flex-end',
    gap: '10px',
    paddingTop: '40px',
  },
  col: { flexGrow: 1, display: 'grid', gap: '8px', justifyItems: 'center', height: '100%', alignContent: 'end' },
  bar: {
    width: '100%',
    borderRadius: '10px 10px 4px 4px',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    transformOrigin: 'bottom',
    transform: { default: 'scaleY(0.05)', [MQ.motion]: 'none' },
    transitionProperty: 'transform',
    transitionDuration: '0.9s',
    transitionTimingFunction: 'cubic-bezier(.2,.7,.2,1)',
  },
  barOn: { transform: 'none' },
  barTop: { backgroundColor: colors.orange },
  barH: (h: string) => ({ height: h }),
  barD: (ms: string) => ({ transitionDelay: ms }),
  hora2: { fontSize: '12px', color: colors.fa },
  notaRitmo: { position: 'absolute', top: '0', left: '4%', transform: 'rotate(-3deg)' },
  puntosRitmo: { display: 'grid', gap: '12px', listStyle: 'none' },
  puntoRitmo: { display: 'flex', gap: '10px', fontSize: '16px', lineHeight: 1.45, color: colors.mu },
  check: { color: colors.lime, flexShrink: 0 },

  /* ——— En todas partes ——— */
  disp: {
    marginTop: '40px',
    display: 'grid',
    gridTemplateColumns: { default: '1fr', [MQ.desk]: '1.3fr 1fr 0.8fr' },
    gap: '14px',
    alignItems: 'stretch',
  },
  dispT: { fontSize: '13px', color: colors.mu, marginTop: '16px' },
  // Barra de menú de Mac con la isla.
  mac: {
    height: '150px',
    borderRadius: '16px',
    backgroundImage: 'linear-gradient(135deg, #2a1a12, #0d0d10 60%)',
    position: 'relative',
    overflow: 'hidden',
  },
  menubar: {
    height: '26px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '10px',
    paddingRight: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    fontSize: '11px',
    color: colors.mu,
  },
  isla: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    paddingTop: '6px',
    paddingBottom: '6px',
    paddingLeft: '12px',
    paddingRight: '12px',
    borderRadius: '99px',
    backgroundColor: '#000',
    color: colors.tx,
    fontSize: '12.5px',
    fontWeight: 500,
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    whiteSpace: 'nowrap',
  },
  islaMac: { position: 'absolute', top: '40px', right: '12px' },
  vivo: { width: '8px', height: '8px', borderRadius: '50%', backgroundColor: colors.orange },
  timer: { color: colors.orange, fontVariantNumeric: 'tabular-nums' },
  // Widget de Windows.
  win: {
    height: '150px',
    borderRadius: '16px',
    backgroundImage: 'linear-gradient(160deg, #10203a, #0b0b10 70%)',
    paddingTop: '14px',
    paddingLeft: '14px',
    paddingRight: '14px',
  },
  widget: {
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: '12px',
    paddingBottom: '12px',
    paddingLeft: '14px',
    paddingRight: '14px',
    fontSize: '13px',
    display: 'grid',
    gap: '6px',
  },
  widgetT: { fontSize: '11px', color: colors.mu, textTransform: 'uppercase', letterSpacing: '0.06em' },
  // iPhone con isla dinámica.
  iphone: {
    height: '150px',
    borderRadius: '30px',
    backgroundImage: 'linear-gradient(180deg, #1b1b1f, #0b0b0d)',
    display: 'grid',
    justifyItems: 'center',
    alignContent: 'start',
    paddingTop: '10px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  reloj: { marginTop: '14px', fontSize: '36px', fontWeight: 300, letterSpacing: '-0.03em' },

  /* ——— Teams ——— */
  teams: {
    marginTop: '40px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    flexWrap: 'wrap',
  },
  avs: { display: 'flex' },
  avT: {
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    display: 'grid',
    placeItems: 'center',
    fontWeight: 600,
    color: '#111',
    marginLeft: '-10px',
    borderWidth: '3px',
    borderStyle: 'solid',
    borderColor: colors.bg,
  },
  avPrimero: { marginLeft: 0 },
  avColor: (c: string) => ({ backgroundColor: c }),

  /* ——— Planes ——— */
  planes: {
    marginTop: '40px',
    display: 'grid',
    gridTemplateColumns: { default: '1fr', [MQ.desk]: '1fr 1fr' },
    gap: '14px',
  },
  planPro: {
    borderColor: 'rgba(239, 122, 53, 0.45)',
    backgroundImage: 'linear-gradient(160deg, rgba(239, 122, 53, 0.12), rgba(239, 122, 53, 0) 60%)',
  },
  planTop: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' },
  planNombre: {
    fontFamily: fonts.cond,
    fontVariationSettings: fonts.condVariation,
    fontWeight: 800,
    textTransform: 'uppercase',
    fontSize: '40px',
    lineHeight: 1,
  },
  precio: { marginTop: '14px', fontSize: '22px', fontWeight: 600, letterSpacing: '-0.02em' },
  planNota: { marginTop: '4px', fontSize: '14.5px', color: colors.mu },
  lista: { marginTop: '20px', display: 'grid', gap: '10px', listStyle: 'none' },
  item: { display: 'flex', gap: '10px', fontSize: '15.5px', lineHeight: 1.4 },
  planPie: { marginTop: '18px', fontSize: '14px', color: colors.mu, textAlign: 'center' },
});

const Check = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" {...stylex.props(st.check)}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

// Encabezado() = etiqueta + título grande + bajada de cada sección.
function Encabezado({ eyebrow, titulo, acento, lead, pronto }: { eyebrow: string; titulo: string; acento?: string; lead?: string; pronto?: boolean }) {
  return (
    <Aparece>
      <div {...stylex.props(base.eyebrow)}>
        {eyebrow}
        {pronto ? <span {...stylex.props(base.pronto)}>Próximamente</span> : null}
      </div>
      <h2 {...stylex.props(base.h2)}>
        {titulo}
        {acento ? (
          <>
            {' '}
            <span {...stylex.props(base.h2Mu)}>{acento}</span>
          </>
        ) : null}
      </h2>
      {lead ? <p {...stylex.props(base.lead)}>{lead}</p> : null}
    </Aparece>
  );
}

/* ---------- 2. Cómo funciona ---------- */
export function ComoFunciona() {
  return (
    <section id="como" {...stylex.props(base.sec)}>
      <Encabezado eyebrow="Cómo funciona" titulo="Le escribís." acento="Orga ordena." />
      <div {...stylex.props(st.como)}>
        <ol {...stylex.props(st.pasos)}>
          {PASOS.map((p, i) => (
            <Aparece key={p.n} as="li" delay={i * 120}>
              <div {...stylex.props(st.paso)}>
                <span {...stylex.props(st.num)}>{p.n}</span>
                <div>
                  <h3 {...stylex.props(st.pasoT)}>{p.t}</h3>
                  <p {...stylex.props(st.pasoP)}>{p.p}</p>
                </div>
              </div>
            </Aparece>
          ))}
        </ol>
        <div {...stylex.props(st.tel)} aria-label="Ejemplo: un chat con Orga en WhatsApp y las tareas que aparecen en la app" role="img">
          <div {...stylex.props(st.telTop)}>
            <span {...stylex.props(st.av)}>O</span>
            <div>
              <div {...stylex.props(st.telNombre)}>Orga</div>
              <div {...stylex.props(st.telEstado)}>en línea</div>
            </div>
          </div>
          <div {...stylex.props(st.chat)}>
            <Aparece delay={0} xstyle={st.burbuja}>
              mañana entrego el informe de marketing a las 5
              <span {...stylex.props(st.hora)}>8:02</span>
            </Aparece>
            <Aparece delay={250} xstyle={st.burbuja}>
              <span {...stylex.props(st.audio)}>
                {[10, 18, 8, 22, 14, 20, 9, 16, 12, 19, 7, 15].map((h, i) => (
                  <i key={i} {...stylex.props(st.barra, st.barH(h + 'px'), st.barD(i * 70 + 'ms'))} />
                ))}
              </span>
              <span {...stylex.props(st.hora)}>0:18 · 8:03</span>
            </Aparece>
            <Aparece delay={500} xstyle={st.burbuja}>
              <span {...stylex.props(st.foto)} />
              <span {...stylex.props(st.hora)}>8:03</span>
            </Aparece>
            <Aparece delay={850} xstyle={[st.burbuja, st.burbujaOrga]}>
              Listo ✳ Te dejé 3 cosas en Hoy. Empezá por el informe.
              <span {...stylex.props(st.hora)}>8:03</span>
            </Aparece>
          </div>
          <div {...stylex.props(st.app)}>
            {[
              ['Entregar informe de marketing', 'Mañana · 5 pm', colors.orange],
              ['Llamar a la dentista', 'Hoy', colors.blue],
              ['Repasar fórmulas del parcial', 'Jue', colors.yellow],
            ].map(([t, m, c], i) => (
              <Aparece key={t} delay={1100 + i * 150} xstyle={st.fila}>
                <span className={stylex.props(st.punto).className} style={{ borderColor: c }} />
                {t}
                <span {...stylex.props(st.filaMeta)}>{m}</span>
              </Aparece>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// Íconos de las tarjetas de "Orga inteligente".
const ICONOS: Record<string, React.ReactNode> = {
  audio: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  ),
  foto: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <circle cx="12" cy="13" r="3.5" />
      <path d="M8 6l1.5-2h5L16 6" />
    </svg>
  ),
  prioridad: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M4 6h10M4 12h7M4 18h4M18 20V5M14.5 8.5 18 5l3.5 3.5" />
    </svg>
  ),
  fecha: (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4M8.5 14.5l2 2 4-4" />
    </svg>
  ),
};

/* ---------- 3. Orga inteligente ---------- */
export function Inteligente() {
  return (
    <section id="inteligente" {...stylex.props(base.sec)}>
      <Encabezado
        eyebrow="Orga inteligente"
        titulo="Vos le hablás."
        acento="Orga hace el resto."
        lead="Nada de formularios ni de acomodar a mano: Orga entiende lo que le mandás como se lo mandás."
      />
      <div {...stylex.props(st.grid4)}>
        {INTELIGENTE.map((f, i) => (
          <Aparece key={f.k} delay={(i % 2) * 120} xstyle={base.card}>
            <div {...stylex.props(st.ico)}>{ICONOS[f.k]}</div>
            <h3 {...stylex.props(st.cardT)}>{f.t}</h3>
            <p {...stylex.props(st.cardP)}>{f.p}</p>
          </Aparece>
        ))}
      </div>
    </section>
  );
}

/* ---------- 4. Aprende de tu ritmo ---------- */
export function Ritmo() {
  const ref = useRef<HTMLDivElement>(null);
  const visto = useVisible(ref, { umbral: 0.4 });
  const max = Math.max(...RITMO.map((r) => r.v));
  return (
    <section id="ritmo" {...stylex.props(base.sec)}>
      <Encabezado eyebrow="Aprende de tu ritmo" titulo="Cada día," acento="más tuyo." />
      <div {...stylex.props(st.ritmo)}>
        <div ref={ref} {...stylex.props(base.card)}>
          <div {...stylex.props(st.barras)} role="img" aria-label="Ejemplo: Orga nota que rendís más a las 9 de la mañana">
            <span {...stylex.props(base.mano, st.notaRitmo)}>tu mejor hora: 9 am</span>
            {RITMO.map((r, i) => (
              <div key={i} {...stylex.props(st.col)}>
                <span
                  {...stylex.props(
                    st.bar,
                    st.barH(Math.round(r.v * 130) + 'px'),
                    st.barD(i * 60 + 'ms'),
                    visto && st.barOn,
                    r.v === max && st.barTop,
                  )}
                />
                <span {...stylex.props(st.hora2)}>{r.h}</span>
              </div>
            ))}
          </div>
        </div>
        <Aparece>
          <ul {...stylex.props(st.puntosRitmo)}>
            {[
              'Se fija a qué hora rendís más y te deja lo difícil para ese momento.',
              'Nota lo que vas pasando para mañana y te ayuda a soltarlo, sin culpa.',
              'Aprende a qué espacio va cada cosa: la U, el trabajo, la casa.',
            ].map((t) => (
              <li key={t} {...stylex.props(st.puntoRitmo)}>
                <Check />
                {t}
              </li>
            ))}
          </ul>
        </Aparece>
      </div>
    </section>
  );
}

/* ---------- 5. En todas partes (próximamente) ---------- */
export function TodasPartes() {
  return (
    <section id="todas-partes" {...stylex.props(base.sec)}>
      <Encabezado
        eyebrow="Orga en todas partes"
        pronto
        titulo="Siempre a la vista."
        lead="Widgets e isla dinámica en Mac, Windows y iPhone: lo que sigue, sin abrir nada."
      />
      <div {...stylex.props(st.disp)}>
        <Aparece>
          <div {...stylex.props(st.mac)} aria-hidden="true">
            <div {...stylex.props(st.menubar)}>
              <span>Wi-Fi</span>
              <span>9:41</span>
            </div>
            <span {...stylex.props(st.isla, st.islaMac)}>
              <i {...stylex.props(st.vivo)} />
              Informe de marketing
              <span {...stylex.props(st.timer)}>18:42</span>
            </span>
          </div>
          <p {...stylex.props(st.dispT)}>Mac · isla en la barra de menú</p>
        </Aparece>
        <Aparece delay={120}>
          <div {...stylex.props(st.win)} aria-hidden="true">
            <div {...stylex.props(st.widget)}>
              <span {...stylex.props(st.widgetT)}>Orga · Hoy</span>
              <span>◯ Entregar informe · 5 pm</span>
              <span>◯ Parcial de Cálculo · 7 pm</span>
            </div>
          </div>
          <p {...stylex.props(st.dispT)}>Windows · widget</p>
        </Aparece>
        <Aparece delay={240}>
          <div {...stylex.props(st.iphone)} aria-hidden="true">
            <span {...stylex.props(st.isla)}>
              <i {...stylex.props(st.vivo)} />
              <span {...stylex.props(st.timer)}>18:42</span>
            </span>
            <span {...stylex.props(st.reloj)}>9:41</span>
          </div>
          <p {...stylex.props(st.dispT)}>iPhone · isla dinámica</p>
        </Aparece>
      </div>
    </section>
  );
}

/* ---------- 6. Orga for Teams (próximamente) ---------- */
export function Teams() {
  return (
    <section id="teams" {...stylex.props(base.sec)}>
      <Encabezado
        eyebrow="Orga for Teams"
        pronto
        titulo="Tu equipo,"
        acento="en la misma página."
        lead="Para el grupo de la U o el equipo de trabajo: un espacio compartido donde Orga reparte, recuerda y nadie se queda colgado."
      />
      <Aparece xstyle={st.teams}>
        <div {...stylex.props(st.avs)} aria-hidden="true">
          {[
            ['S', colors.orange],
            ['D', colors.lime],
            ['G', colors.pink],
            ['A', colors.blue],
          ].map(([l, c], i) => (
            <span key={l} {...stylex.props(st.avT, i === 0 && st.avPrimero, st.avColor(c))}>
              {l}
            </span>
          ))}
        </div>
        <span {...stylex.props(base.mano)}>¿quién hace qué? Orga se acuerda.</span>
      </Aparece>
    </section>
  );
}

/* ---------- 7. Planes ---------- */
export function Planes() {
  return (
    <section id="planes" {...stylex.props(base.sec)}>
      <Encabezado eyebrow="Planes" titulo="Empezá gratis." />
      <div {...stylex.props(st.planes)}>
        {PLANES.map((p, i) => (
          <Aparece key={p.k} delay={i * 120} xstyle={[base.card, p.k === 'pro' && st.planPro]}>
            <div {...stylex.props(st.planTop)}>
              <h3 {...stylex.props(st.planNombre)}>{p.nombre}</h3>
              {p.k === 'pro' ? <span {...stylex.props(base.pronto)}>Próximamente</span> : null}
            </div>
            <div {...stylex.props(st.precio)}>
              {p.k === 'gratis' ? (
                <Trazo kind="under" k="plan-gratis">
                  {p.precio}
                </Trazo>
              ) : (
                p.precio
              )}
            </div>
            <p {...stylex.props(st.planNota)}>{p.nota}</p>
            <ul {...stylex.props(st.lista)}>
              {p.puntos.map((t) => (
                <li key={t} {...stylex.props(st.item)}>
                  <Check />
                  {t}
                </li>
              ))}
            </ul>
          </Aparece>
        ))}
      </div>
      <p {...stylex.props(st.planPie)}>Los de la lista de espera se enteran primero.</p>
    </section>
  );
}
