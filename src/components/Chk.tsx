import { cloneElement } from 'react';
import * as stylex from '@stylexjs/stylex';
import { I } from '@/lib/icons';
import { colors } from '@/styles/tokens.stylex';

type ChkSize = 'sm';

type ChkProps = {
  done?: boolean;
  closing?: boolean;
  onClick?: () => void;
  label?: string;
  size?: ChkSize;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // .chk — círculo para marcar una tarea hecha
  root: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    borderWidth: '1.5px',
    borderStyle: 'solid',
    borderColor: {
      default: 'rgba(255, 255, 255, 0.4)',
      ':hover': '#fff',
    },
    flex: 'none',
    display: 'grid',
    placeItems: 'center',
    transition: 'all 0.2s',
  },
  // .chk.sm (kanban) y el mismo 20px de .ctask .chk
  sm: {
    width: '20px',
    height: '20px',
  },
  // .closing .chk — naranja lleno mientras se tacha
  filled: {
    backgroundColor: colors.orange,
    borderColor: {
      default: colors.orange,
      ':hover': colors.orange,
    },
  },
  // .chk svg — tamaño fijo; opacidad 0 hasta hover / filled
  icon: {
    width: '13px',
    height: '13px',
    opacity: 0,
  },
  // .chk:hover svg — el check fantasma (stroke blanco). Padre lleva defaultMarker().
  iconHover: {
    opacity: {
      default: 0,
      [stylex.when.ancestor(':hover')]: 0.4,
    },
    stroke: {
      [stylex.when.ancestor(':hover')]: '#fff',
    },
  },
  // .closing .chk svg
  iconFilled: {
    opacity: 1,
    stroke: '#111',
  },
});

// Elige el estilo de tamaño. undefined = 24px (como .chk suelto).
function sizeStyle(size: ChkSize | undefined) {
  switch (size) {
    case 'sm':
      return st.sm;
    case undefined:
      return false;
    default: {
      const _never: never = size;
      return _never;
    }
  }
}

// Círculo para marcar una tarea: vacío, hover con check fantasma, o naranja al cerrar.
export default function Chk({ done, closing, onClick, label, size, xstyle }: ChkProps) {
  const filled = Boolean(done || closing);
  const icon = cloneElement(
    I.check,
    stylex.props(st.icon, filled ? st.iconFilled : st.iconHover),
  );
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? 'Marcar hecha'}
      {...stylex.props(stylex.defaultMarker(), st.root, filled && st.filled, sizeStyle(size), xstyle)}
    >
      {icon}
    </button>
  );
}
