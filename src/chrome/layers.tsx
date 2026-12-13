'use client';
import * as stylex from '@stylexjs/stylex';
import { DRAWERS, MODALS } from '@/chrome/overlays';
import { closeAll, useUI } from '@/state/ui';
import { glass, sizes } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';
import { ui } from '@/styles/ui';

const pop = stylex.keyframes({
  from: {
    opacity: 0,
    transform: 'scale(0.96) translateY(10px)',
  },
});

const st = stylex.create({
  // .scrim
  scrim: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    backdropFilter: 'blur(3px)',
    opacity: 0,
    pointerEvents: 'none',
    transition: 'opacity 0.25s',
    zIndex: 60,
  },
  // .scrim.on
  scrimOn: {
    opacity: 1,
    pointerEvents: 'auto',
  },
  // .drawer
  drawer: {
    position: 'fixed',
    top: { default: '12px', [MQ.phone]: 'auto' },
    right: { default: '12px', [MQ.phone]: '8px' },
    bottom: { default: '12px', [MQ.phone]: '8px' },
    left: { default: 'auto', [MQ.phone]: '8px' },
    width: { default: '420px', [MQ.phone]: 'auto' },
    maxWidth: 'calc(100% - 24px)',
    maxHeight: { [MQ.phone]: '86vh' },
    zIndex: 65,
    padding: { default: '26px', [MQ.phone]: '22px' },
    borderRadius: sizes.rSheet,
    backgroundImage: 'linear-gradient(155deg, rgba(40, 40, 44, 0.92), rgba(16, 16, 18, 0.95))',
    // En celular, como las tarjetas de Hoy tras la limpieza móvil: sin borde ni sombra de vidrio
    // (la hoja ya se separa del fondo con el oscurecido de atrás).
    borderColor: { default: glass.borderColor, [MQ.phone]: 'transparent' },
    boxShadow: { default: glass.shadow, [MQ.phone]: 'none' },
    transform: { default: 'translateX(110%)', [MQ.phone]: 'translateY(110%)' },
    transition: 'transform 0.35s cubic-bezier(0.2, 0.9, 0.25, 1)',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
  },
  // .drawer.on
  drawerOn: {
    transform: 'none',
  },
  // .modal
  modal: {
    position: 'fixed',
    inset: 0,
    zIndex: 66,
    display: 'grid',
    placeItems: 'center',
    padding: '24px',
    pointerEvents: 'none',
  },
  // .modal > .box
  box: {
    pointerEvents: 'auto',
    width: 'min(480px, 100%)',
    maxHeight: 'calc(100vh - 48px)',
    overflow: 'auto',
    borderRadius: sizes.rSheet,
    padding: '28px',
    backgroundImage: 'linear-gradient(155deg, rgba(40, 40, 44, 0.95), rgba(16, 16, 18, 0.97))',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: glass.borderColor,
    boxShadow: '0 40px 90px -20px rgba(0, 0, 0, 0.8)',
    animationName: pop,
    animationDuration: '0.3s',
    animationTimingFunction: 'cubic-bezier(0.2, 0.9, 0.25, 1.2)',
  },
  // .modal > .box.wide
  wide: {
    width: 'min(760px, 100%)',
  },
});

// DrawerHost() dibuja el panel lateral derecho (detalle de tarea).
function DrawerHost() {
  const drawer = useUI((u) => u.drawer);
  // Hoy el registro solo tiene `task`; un kind nuevo en DrawerState hay que pintarlo acá.
  const inner = drawer ? <DRAWERS.task id={drawer.id} learned={drawer.learned} /> : null;
  return (
    <aside {...stylex.props(ui.glass, st.drawer, drawer && st.drawerOn)} aria-label="Detalle">
      {inner}
    </aside>
  );
}

// ModalHost() dibuja la ventana al centro según DRAWERS/MODALS.
function ModalHost() {
  const modal = useUI((u) => u.modal);
  if (!modal) return null;
  let node = null;
  let wide = false;
  switch (modal.kind) {
    case 'connect': {
      const Connect = MODALS.connect.C;
      node = <Connect k={'k' in modal && typeof modal.k === 'string' ? modal.k : ''} />;
      wide = MODALS.connect.wide;
      break;
    }
    case 'share': {
      const Share = MODALS.share.C;
      node = <Share />;
      wide = MODALS.share.wide;
      break;
    }
    case 'tour': {
      const Tour = MODALS.tour.C;
      node = <Tour />;
      wide = MODALS.tour.wide;
      break;
    }
    default:
      return null;
  }
  return (
    <div {...stylex.props(st.modal)} role="dialog" aria-modal="true">
      <div {...stylex.props(st.box, wide && st.wide)}>{node}</div>
    </div>
  );
}

// Layers() monta el fondo oscuro, el panel derecho y el modal del registro overlays.tsx.
export default function Layers() {
  const open = useUI((u) => Boolean(u.drawer || u.modal));
  return (
    <>
      <div {...stylex.props(st.scrim, open && st.scrimOn)} onClick={closeAll} />
      <DrawerHost />
      <ModalHost />
    </>
  );
}
