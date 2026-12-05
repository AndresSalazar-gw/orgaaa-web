'use client';
import { useEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { ui } from '@/styles/ui';
import { st } from './entry.styles';

type CodeStepProps = {
  email: string;
  busy: boolean;
  cta: string;
  onVerify: (code: string) => void;
  onResend: () => Promise<boolean>;
  onChangeEmail: () => void;
};

const WAIT = 30; // segundos antes de poder pedir otro código

// CodeStep() pide el código de 6 dígitos que Clerk mandó al correo.
export default function CodeStep({ email, busy, cta, onVerify, onResend, onChangeEmail }: CodeStepProps) {
  const [code, setCode] = useState('');
  const [left, setLeft] = useState(WAIT);
  const sentFor = useRef('');

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  // Con los 6 dígitos completos, verifica solo (una vez por código).
  useEffect(() => {
    if (code.length === 6 && !busy && sentFor.current !== code) {
      sentFor.current = code;
      onVerify(code);
    }
  }, [code, busy, onVerify]);

  return (
    <>
      <h1 {...stylex.props(ui.h1, st.formH1)}>
        Revisá tu
        <br />
        <span {...stylex.props(ui.h1Span)}>correo.</span>
      </h1>
      <p {...stylex.props(st.sent)}>
        Te mandamos un código de 6 dígitos a <span {...stylex.props(st.sentMail)}>{email}</span>
      </p>
      <form
        {...stylex.props(st.stack)}
        onSubmit={(e) => {
          e.preventDefault();
          sentFor.current = code;
          onVerify(code);
        }}
      >
        <input
          {...stylex.props(ui.inp, st.code)}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Código de 6 dígitos"
          placeholder="······"
          maxLength={6}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        />
        <button {...stylex.props(ui.wbtn, ui.wbtnFull)} type="submit" disabled={busy || code.length < 6}>
          {busy ? 'Revisando…' : cta}
        </button>
      </form>
      <div {...stylex.props(st.codeActs)}>
        <button type="button" {...stylex.props(st.linkBtn)} onClick={onChangeEmail}>
          Cambiar correo
        </button>
        <button
          type="button"
          {...stylex.props(st.linkBtn)}
          disabled={busy || left > 0}
          onClick={async () => {
            if (await onResend()) {
              setCode('');
              sentFor.current = '';
              setLeft(WAIT);
            }
          }}
        >
          {left > 0 ? `Reenviar en ${left}s` : 'Reenviar código'}
        </button>
      </div>
    </>
  );
}
