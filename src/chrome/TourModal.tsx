'use client';
import * as stylex from '@stylexjs/stylex';
import { addWs } from '@/screens/cuenta/actions';
import { BGS, bgNow } from '@/chrome/bg';
import { coachStart } from '@/chrome/coach';
import { go, isApp } from '@/lib/routes';
import { reset, setBg } from '@/state/actions';
import { setS, useS } from '@/state/store';
import { closeAll, useUI } from '@/state/ui';
import { colors } from '@/styles/tokens.stylex';
import { ui } from '@/styles/ui';

const TOUR = [
  [
    'Entrada',
    [
      ['bienvenida', 'Bienvenido'],
      ['iniciar-sesion', 'Iniciar sesión'],
      ['lista-espera', 'Lista de espera'],
      ['intro', 'Intro (4)'],
      ['crear-perfil', 'Crear perfil (4)'],
    ],
  ],
  [
    // Grupo de pantallas del día (antes "Daily").
    'Hoy',
    [
      ['hoy', 'Hoy'],
      ['semana', 'Semana'],
      ['orga', 'Hey Orga'],
    ],
  ],
  [
    'Cuenta',
    [
      ['cuenta', 'Perfil'],
      ['resumen', 'Resumen diario'],
      ['progreso', 'Tu progreso'],
      ['recap', 'Tu Recap'],
      ['conexiones', 'Conexiones'],
      ['widgets', 'Widgets'],
      ['plan', 'Tu plan'],
      ['nuevo-workspace', 'Nuevo workspace'],
    ],
  ],
] as const;

const st = stylex.create({
  // título del recorrido (antes style inline)
  h: {
    fontSize: '26px',
    fontWeight: 500,
    letterSpacing: '-0.03em',
  },
  sub: {
    marginTop: '4px',
  },
  // .qlab
  qlab: {
    fontSize: '13px',
    color: colors.mu,
    marginTop: '26px',
    marginRight: '2px',
    marginBottom: '12px',
    marginLeft: '2px',
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  foot: {
    display: 'flex',
    gap: '8px',
    marginTop: '24px',
  },
  sp: {
    flex: 1,
  },
});

// jump() salta a cualquier pantalla (A.jump): autenticación de demo + go().
function jump(r: string) {
  if (r === 'nuevo-workspace') {
    addWs();
    return;
  }
  setS((s) => {
    if (isApp(r)) {
      s.authed = true;
      s.onboarded = true;
    }
    if (r === 'intro') s.introI = 0;
    if (r === 'crear-perfil') s.pfI = 0;
  });
  go(r);
}

// startCoach() cierra el modal y arranca el mini tutorial.
function startCoach() {
  closeAll();
  coachStart();
}

// TourModal() es el HTML del recorrido (tourHtml): chips de pantalla, fondo y acciones.
export default function TourModal(_props: Record<string, unknown>) {
  const route = useUI((u) => u.route);
  const bg = useS((s) => s.bg);
  const currentBg = bgNow(bg);
  return (
    <>
      <h3 {...stylex.props(st.h)}>Recorrido</h3>
      <p {...stylex.props(ui.label, st.sub)}>Saltá a cualquier pantalla. Solo existe en la demo.</p>
      {TOUR.map(([g, rs]) => (
        <div key={g}>
          <p {...stylex.props(st.qlab)}>{g}</p>
          <div {...stylex.props(ui.chiprow)}>
            {rs.map(([r, l]) => (
              <button
                type="button"
                key={r}
                {...stylex.props(ui.chip, route === r && ui.chipOn)}
                onClick={() => jump(r)}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      ))}
      <p {...stylex.props(st.qlab)}>Fondo</p>
      <div {...stylex.props(ui.chiprow)}>
        {BGS.map(([k, l]) => (
          <button
            type="button"
            key={k}
            {...stylex.props(ui.chip, currentBg === k && ui.chipOn)}
            onClick={() => setBg(k)}
          >
            {l}
          </button>
        ))}
      </div>
      <div {...stylex.props(st.foot)}>
        <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={closeAll}>
          Cerrar
        </button>
        <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={startCoach}>
          Ver tutorial
        </button>
        <span {...stylex.props(st.sp)} />
        <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={reset}>
          Empezar desde cero
        </button>
      </div>
    </>
  );
}
