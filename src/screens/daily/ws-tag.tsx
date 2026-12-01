'use client';
import * as stylex from '@stylexjs/stylex';
import { wsCol, wsName } from '@/lib/core';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { st } from './daily.styles';

type WsTagProps = {
  id: string | null | undefined;
  onClick?: () => void;
  dim?: boolean;
  xstyle?: stylex.StyleXStyles;
};

// wsTag() dibuja la etiqueta de color del workspace. Sin id muestra '¿Dónde va?'.
export default function WsTag({ id, onClick, dim, xstyle }: WsTagProps) {
  const s = useS();
  if (!id) {
    return (
      <button type="button" onClick={onClick} {...stylex.props(ui.wstag, ui.wstagAsk, xstyle)}>
        ¿Dónde va?
      </button>
    );
  }
  const color = wsCol(id, s);
  const x = stylex.props(ui.wstag, dim && st.wstDim, xstyle);
  return (
    <button
      type="button"
      onClick={onClick}
      {...x}
      style={{ ...x.style, ['--c' as string]: color }}
    >
      {wsName(id, s)}
    </button>
  );
}
