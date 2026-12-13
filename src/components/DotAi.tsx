import * as stylex from '@stylexjs/stylex';
import { cuentaActiva } from '@/state/modo';
import { useS } from '@/state/store';
import { colors } from '@/styles/tokens.stylex';

type DotAiProps = {
  on: boolean;
  mini?: boolean;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // .dotai — “IA en vivo” (verde) o “Demo” (gris)
  root: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: colors.mu,
  },
  // .chat-hd .dotai.mini — solo el puntito, el nombre va en el tooltip
  mini: {
    gap: 0,
    padding: '6px',
    cursor: 'help',
  },
  // .dotai i
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    backgroundColor: colors.fa,
    display: 'block',
  },
  // .dotai.on i
  dotOn: {
    backgroundColor: '#6ee7a0',
    boxShadow: '0 0 10px #6ee7a0',
  },
});

// ai() muestra el indicador 'IA en vivo' (verde) o 'Demo' (gris).
// mini = orgaDot() del chat: solo el punto, tooltip Claude / Demo.
// Con cuenta real no es una demo: el indicador grande no se muestra y el del chat dice Claude.
export default function DotAi({ on, mini, xstyle }: DotAiProps) {
  // Se relee en cada cambio del estado (entrar o salir de una cuenta reemplaza el estado entero).
  const real = useS(() => cuentaActiva() !== null);
  if (real && !mini) return null;
  if (real) on = true;
  const label = mini ? (on ? 'Claude' : 'Demo') : on ? 'IA en vivo' : 'Demo';
  return (
    <span
      {...stylex.props(st.root, mini && st.mini, xstyle)}
      title={mini ? label : undefined}
      aria-label={mini ? label : undefined}
    >
      <i {...stylex.props(st.dot, on && st.dotOn)} />
      {mini ? null : label}
    </span>
  );
}
