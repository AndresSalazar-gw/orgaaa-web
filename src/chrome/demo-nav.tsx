'use client';
import * as stylex from '@stylexjs/stylex';
import { openModal } from '@/state/ui';
import { MQ } from '@/styles/media.stylex';

const st = stylex.create({
  // .demo-nav — botón de recorrido (solo demo).
  btn: {
    position: 'fixed',
    right: { default: '16px', [MQ.phone]: '12px' },
    bottom: { default: '16px', [MQ.phone]: '96px' },
    zIndex: 58,
    padding: '9px 14px',
    borderRadius: '99px',
    fontSize: '12.5px',
    fontWeight: 600,
    backgroundColor: { default: 'rgba(20, 20, 22, 0.85)', ':hover': '#222' },
    color: '#fff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backdropFilter: 'blur(12px)',
  },
});

// ¿Se muestra el botón? En desarrollo siempre; en producción solo con NEXT_PUBLIC_DEMO_NAV=1
// (para un sitio de demo puntual). Next.js reemplaza estas variables al compilar.
const MOSTRAR = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_DEMO_NAV === '1';

// DemoNav() abre el modal de pantallas. Borrar al lanzar.
export default function DemoNav() {
  if (!MOSTRAR) return null;
  return (
    <button
      type="button"
      {...stylex.props(st.btn)}
      aria-label="Recorrido de pantallas"
      onClick={() => openModal({ kind: 'tour' })}
    >
      ☰ Pantallas
    </button>
  );
}
