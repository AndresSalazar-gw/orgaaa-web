'use client';
/* =========================================================
   REGISTRO DE CAPAS (contrato fijo, no editar sin avisar)
   El drawer y el modal se abren con openDrawer({ kind, ... }) / openModal({ kind, ... }) (src/state/ui.ts).
   Cada kind se dibuja con el componente de su dueño:
   ========================================================= */
import TaskDrawer from '@/screens/daily/TaskDrawer';
import ConnectModal from '@/screens/cuenta/ConnectModal';
import ShareModal from '@/screens/cuenta/ShareModal';
import TourModal from '@/chrome/TourModal';

// Contenido del panel lateral según su kind.
export const DRAWERS = {
  task: TaskDrawer, // props: { id: string; learned?: string }
} as const;

// Contenido del modal según su kind. wide = la caja ancha (antes clase 'wide').
export const MODALS = {
  connect: { C: ConnectModal, wide: false }, // props: { k: string }
  share: { C: ShareModal, wide: false },
  tour: { C: TourModal, wide: true },
} as const;
