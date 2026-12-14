'use client';
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import * as stylex from '@stylexjs/stylex';
import { eliminarWs, renombrarWs } from '@/screens/cuenta/actions';
import { useS } from '@/state/store';
import { colors, glass } from '@/styles/tokens.stylex';
import { MQ } from '@/styles/media.stylex';
import { ui } from '@/styles/ui';

type Modo = 'cerrado' | 'menu' | 'renombrar' | 'archivar';

// WsMenu() botón "⋯" junto al nombre de un workspace: Renombrar y Archivar (con confirmación).
// El menú y los diálogos van en un portal (encima de todo): así no los recorta la barra lateral
// y en el celular se ven como una hoja abajo, fáciles de tocar.
export default function WsMenu({ id, xstyle }: { id: string; xstyle?: stylex.StyleXStyles }) {
  const w = useS((s) => s.workspaces.find((x) => x.id === id));
  const pendientes = useS((s) => s.tasks.filter((t) => t.ws === id && !t.done).length);
  const [modo, setModo] = useState<Modo>('cerrado');
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [nombre, setNombre] = useState('');
  const boton = useRef<HTMLButtonElement>(null);

  // Ubica el menú debajo del "⋯" (sin salirse de la pantalla).
  useLayoutEffect(() => {
    if (modo !== 'menu' || !boton.current) return;
    const r = boton.current.getBoundingClientRect();
    setPos({ top: Math.min(r.bottom + 6, window.innerHeight - 120), left: Math.max(8, Math.min(r.right - 180, window.innerWidth - 188)) });
  }, [modo]);

  // Escape cierra lo que esté abierto.
  useEffect(() => {
    if (modo === 'cerrado') return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setModo('cerrado');
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [modo]);

  if (!w) return null;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (renombrarWs(id, nombre)) setModo('cerrado');
  };

  const capa =
    modo === 'cerrado' || typeof document === 'undefined'
      ? null
      : createPortal(
          <div {...stylex.props(est.fondo, modo !== 'menu' && est.fondoOscuro)} onClick={() => setModo('cerrado')}>
            {modo === 'menu' ? (
              <div
                role="menu"
                aria-label={'Opciones de ' + w.name}
                {...stylex.props(est.menu)}
                style={pos ? { top: pos.top, left: pos.left } : undefined}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  role="menuitem"
                  autoFocus
                  {...stylex.props(est.item)}
                  onClick={() => {
                    setNombre(w.name);
                    setModo('renombrar');
                  }}
                >
                  Renombrar
                </button>
                <button type="button" role="menuitem" {...stylex.props(est.item, est.itemPeligro)} onClick={() => setModo('archivar')}>
                  Archivar
                </button>
              </div>
            ) : (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={modo === 'renombrar' ? 'Renombrar ' + w.name : 'Archivar ' + w.name}
                {...stylex.props(est.dialogo)}
                onClick={(e) => e.stopPropagation()}
              >
                {modo === 'renombrar' ? (
                  <form onSubmit={guardar}>
                    <p {...stylex.props(est.titulo)}>Renombrar workspace</p>
                    <input
                      autoFocus
                      aria-label={'Nuevo nombre para ' + w.name}
                      value={nombre}
                      maxLength={60}
                      onChange={(e) => setNombre(e.target.value)}
                      {...stylex.props(ui.inp, ui.glass, est.input)}
                    />
                    <div {...stylex.props(est.acciones)}>
                      <button type="button" onClick={() => setModo('cerrado')} {...stylex.props(ui.chip)}>
                        Cancelar
                      </button>
                      <button type="submit" {...stylex.props(ui.chip, ui.chipOn)}>
                        Guardar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p {...stylex.props(est.titulo)}>¿Archivar «{w.name}»?</p>
                    <p {...stylex.props(ui.label, est.texto)}>
                      {pendientes
                        ? `${pendientes === 1 ? 'Su tarea queda' : `Sus ${pendientes} tareas quedan`} sin workspace (en "Todo"). No se borra nada.`
                        : 'No tiene tareas pendientes. No se borra nada.'}
                    </p>
                    <div {...stylex.props(est.acciones)}>
                      <button type="button" autoFocus onClick={() => setModo('cerrado')} {...stylex.props(ui.chip)}>
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setModo('cerrado');
                          eliminarWs(id);
                        }}
                        {...stylex.props(ui.chip, est.peligro)}
                      >
                        Archivar
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>,
          document.body,
        );

  return (
    <>
      <button
        ref={boton}
        type="button"
        aria-label={'Opciones de ' + w.name}
        aria-haspopup="menu"
        aria-expanded={modo === 'menu'}
        onClick={(e) => {
          e.stopPropagation();
          setModo(modo === 'cerrado' ? 'menu' : 'cerrado');
        }}
        {...stylex.props(est.puntos, xstyle)}
      >
        ⋯
      </button>
      {capa}
    </>
  );
}

const est = stylex.create({
  puntos: {
    flexShrink: 0,
    minWidth: 32,
    minHeight: 32,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    fontSize: 18,
    lineHeight: 1,
    color: { default: colors.mu, ':hover': '#fff' },
    backgroundColor: { default: 'transparent', ':hover': 'rgba(255, 255, 255, 0.08)' },
  },
  fondo: {
    position: 'fixed',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    display: 'flex',
    alignItems: { default: 'center', [MQ.phone]: 'flex-end' },
    justifyContent: 'center',
  },
  fondoOscuro: {
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  menu: {
    position: 'fixed',
    minWidth: 180,
    paddingTop: 6,
    paddingBottom: 6,
    borderRadius: 14,
    backgroundColor: '#161616',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: glass.borderColor,
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5)',
    display: 'grid',
  },
  item: {
    textAlign: 'left',
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 16,
    paddingRight: 16,
    fontSize: 14,
    backgroundColor: { default: 'transparent', ':hover': 'rgba(255, 255, 255, 0.07)' },
  },
  itemPeligro: {
    color: colors.orange,
  },
  dialogo: {
    width: { default: 380, [MQ.phone]: '100%' },
    maxWidth: '100%',
    paddingTop: 22,
    paddingBottom: { default: 22, [MQ.phone]: 'calc(22px + env(safe-area-inset-bottom))' },
    paddingLeft: 22,
    paddingRight: 22,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: { default: 20, [MQ.phone]: 0 },
    borderBottomRightRadius: { default: 20, [MQ.phone]: 0 },
    backgroundColor: '#141414',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: glass.borderColor,
  },
  titulo: {
    margin: 0,
    fontSize: 17,
    fontWeight: 600,
  },
  texto: {
    marginTop: 8,
    fontSize: 13.5,
    lineHeight: 1.45,
  },
  input: {
    width: '100%',
    marginTop: 16,
  },
  acciones: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 20,
  },
  peligro: {
    color: colors.orange,
    borderColor: { default: 'rgba(239, 122, 53, 0.5)', ':hover': colors.orange },
  },
});
