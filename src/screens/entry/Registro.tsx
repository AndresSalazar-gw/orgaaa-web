'use client';
import { useCallback, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { useSignUp } from '@clerk/nextjs';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { authError, finishAuth, isAuthCode } from '@/lib/auth';
import { setS } from '@/state/store';
import { toast } from '@/state/ui';
import { ui } from '@/styles/ui';
import BrandSide from './brand-side';
import CodeStep from './code-step';
import { st } from './entry.styles';
import FormSide from './form-side';
import { ico } from './ico';

const OK_MAIL = /\S+@\S+\.\S+/;

// Registro() crea la cuenta con Google o con correo + código (Clerk, UI propia) y lleva a la intro.
export default function Registro() {
  const { signUp, fetchStatus } = useSignUp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'form' | 'code'>('form');
  const busy = fetchStatus === 'fetching';

  const google = async () => {
    const { error } = await signUp.sso({
      strategy: 'oauth_google',
      redirectUrl: '/',
      redirectCallbackUrl: '/sso-callback',
    });
    if (error) toast(authError(error));
  };

  const create = async () => {
    const n = name.trim();
    const mail = email.trim();
    if (!n) return toast('¿Cómo te llamás?');
    if (!OK_MAIL.test(mail)) return toast('Revisá tu correo');
    const { error } = await signUp.create({ emailAddress: mail, unsafeMetadata: { name: n } });
    if (error) {
      toast(authError(error));
      // Ya tiene cuenta: lo mandamos a iniciar sesión con el correo escrito.
      if (isAuthCode(error, 'form_identifier_exists')) {
        setS((s) => void (s.profile.email = mail));
        go('iniciar-sesion');
      }
      return;
    }
    await sendCode();
  };

  const sendCode = async (): Promise<boolean> => {
    const { error } = await signUp.verifications.sendEmailCode();
    if (error) {
      toast(authError(error));
      return false;
    }
    setStep('code');
    return true;
  };

  const verify = useCallback(
    async (code: string) => {
      const { error } = await signUp.verifications.verifyEmailCode({ code });
      if (error) {
        toast(authError(error));
        return;
      }
      if (signUp.status !== 'complete') {
        toast('Falta un dato para crear la cuenta. Probá con Google.');
        return;
      }
      await signUp.finalize({
        navigate: finishAuth('intro', () =>
          setS((s) => {
            s.profile.name = name.trim();
            s.introI = 0;
          }),
        ),
      });
    },
    [signUp, name],
  );

  return (
    <div {...stylex.props(st.split, st.splitCompacto)}>
      <BrandSide
        lead="Del caaaos"
        accent="al orden."
        p="Conectá lo que ya ocupás. Orga lee, ordena y te dice cómo empezar."
        compacto={{ backTo: 'bienvenida', pCelular: 'Conectá lo que ya ocupás. Orga lo ordena.' }}
      />
      <FormSide backTo="bienvenida" compacto>
        {step === 'code' ? (
          <CodeStep
            email={email.trim()}
            busy={busy}
            cta="Crear cuenta"
            onVerify={verify}
            onResend={sendCode}
            onChangeEmail={() => setStep('form')}
          />
        ) : (
          <>
            {/* En celular este título se esconde: el título grande ya está arriba. */}
            <h1 {...stylex.props(ui.h1, st.formH1, st.ocultoEnCelular)}>
              Creá tu
              <br />
              <span {...stylex.props(ui.h1Span)}>cuenta.</span>
            </h1>
            <button type="button" {...stylex.props(st.gbtnGoogle, st.googleCompacto)} onClick={google} disabled={busy}>
              {ico(I.google, st.gbtnGoogleIcon)}
              Registrarte con Google
            </button>
            <div {...stylex.props(st.or)}>
              <span {...stylex.props(st.orLine)} />
              o con tu correo
              <span {...stylex.props(st.orLine)} />
            </div>
            <form
              {...stylex.props(st.stack, st.formCompacto)}
              onSubmit={(e) => {
                e.preventDefault();
                void create();
              }}
            >
              <input
                {...stylex.props(ui.inp, st.inputCompacto)}
                placeholder="Tu nombre"
                aria-label="Tu nombre"
                autoComplete="given-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                {...stylex.props(ui.inp, st.inputCompacto)}
                type="email"
                placeholder="Correo"
                aria-label="Correo"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button {...stylex.props(ui.wbtn, ui.wbtnFull, st.botonCompacto)} type="submit" disabled={busy}>
                {busy ? 'Mandando…' : 'Mandame un código'}
              </button>
            </form>
            <p {...stylex.props(ui.fine, st.ocultoEnCelular)}>Sin contraseñas: te llega un código al correo.</p>
            <p {...stylex.props(st.switch, st.switchCompacto)}>
              ¿Ya tenés cuenta?{' '}
              <button type="button" {...stylex.props(st.switchBtn)} onClick={() => go('iniciar-sesion')}>
                Iniciá sesión
              </button>
            </p>
          </>
        )}
        {/* Clerk monta acá el captcha anti-bots del registro. */}
        <div id="clerk-captcha" />
      </FormSide>
    </div>
  );
}
