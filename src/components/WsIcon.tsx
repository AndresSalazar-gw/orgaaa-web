import * as stylex from '@stylexjs/stylex';

type WsIconSize = 'xs';

type WsIconProps = {
  icon: string;
  color?: string;
  size?: WsIconSize;
  add?: boolean;
  xstyle?: stylex.StyleXStyles;
};

const st = stylex.create({
  // .wsico — ícono cuadrado de un workspace
  root: {
    width: '30px',
    height: '30px',
    borderRadius: '9px',
    display: 'grid',
    placeItems: 'center',
    fontSize: '13px',
    fontWeight: 700,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    flex: 'none',
  },
  // .wsico.xs
  xs: {
    width: '20px',
    height: '20px',
    borderRadius: '6px',
    fontSize: '10px',
  },
  // .wsico.add — botón “agregar” / “ver perfil”
  add: {
    borderWidth: '1px',
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'transparent',
    backgroundImage: 'none',
  },
  // Cuando hay color de workspace: fondo = color, texto negro (como en la versión sin React)
  painted: (c: string) => ({
    backgroundColor: c,
    color: '#111',
  }),
});

// Elige el estilo de tamaño. undefined = 30px (como .wsico suelto).
function sizeStyle(size: WsIconSize | undefined) {
  switch (size) {
    case 'xs':
      return st.xs;
    case undefined:
      return false;
    default: {
      const _never: never = size;
      return _never;
    }
  }
}

// Ícono de workspace: letra o ✳, a veces pintado con el color del espacio.
export default function WsIcon({ icon, color, size, add, xstyle }: WsIconProps) {
  return (
    <span {...stylex.props(st.root, sizeStyle(size), add && st.add, color ? st.painted(color) : false, xstyle)}>
      {icon}
    </span>
  );
}
