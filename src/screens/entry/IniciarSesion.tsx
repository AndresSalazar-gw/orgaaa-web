'use client';
import { useCallback, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { useSignIn } from '@clerk/nextjs';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { recordarCorreoEnEspera } from '@/lib/acceso';
import { authError, finishAuth, isAuthCode } from '@/lib/auth';
import { useS } from '@/state/store';
import { toast } from '@/state/ui';
import { ui } from '@/styles/ui';
import BrandSide from './brand-side';
import CodeStep from './code-step';
import { st } from './entry.styles';
import FormSide from './form-side';
import { ico } from './ico';

const OK_MAIL = /\S+@\S+\.\S+/;

// IniciarSesion() entra con Google o con un código que llega al correo (Clerk, UI propia).
// Es solo para el equipo: el registro público está cerrado (ver /lista-espera).
export default function IniciarSesion() {
  const saved = useS((s) => s.profile.email);
  const { signIn, fetchStatus } = useSignIn();
  const [email, setEmail] = useState(saved);
  const [step, setStep] = useState<'email' | 'code'>('email');
  const busy = fetchStatus === 'fetching';

  const google = async () => {
    const { error } = await signIn.sso({
      strategy: 'oauth_google',
      redirectUrl: '/',
      redirectCallbackUrl: '/sso-callback',
    });
    if (error) toast(authError(error));
  };

  const sendCode = async (): Promise<boolean> => {
    const mail = email.trim();
    if (!OK_MAIL.test(mail)) {
      toast('Revisá tu correo');
      return false;
    }
    const { error } = await signIn.emailCode.sendCode({ emailAddress: mail });
    if (error) {
      // Sin cuenta (el registro público está cerrado): va a la pantalla de lista de espera.
      if (isAuthCode(error, 'form_identifier_not_found')) {
        recordarCorreoEnEspera(mail);
        go('lista-espera');
        return false;
      }
      toast(authError(error));
      return false;
    }
    setStep('code');
    return true;
  };

  const verify = useCallback(
    async (code: string) => {
      const { error } = await signIn.emailCode.verifyCode({ code });
      if (error) {
        toast(authError(error));
        return;
      }
      if (signIn.status !== 'complete') {
        toast('Falta un paso para entrar. Probá con Google.');
        return;
      }
      await signIn.finalize({ navigate: finishAuth('hoy', () => toast('Hola de nuevo ✳')) });
    },
    [signIn],
  );

  return (
    <div {...stylex.props(st.split, st.splitCompacto)}>
      <BrandSide
        lead="Hola de"
        accent="nuevo."
        p="Tu día ya está ordenado. Entrá y empezá por lo primero."
        compacto={{ backTo: 'bienvenida', pCelular: 'Tu día ya está ordenado. Entrá y empezá.' }}
      />
      <FormSide backTo="bienvenida" compacto>
        {step === 'code' ? (
          <CodeStep
            email={email.trim()}
            busy={busy}
            cta="Entrar"
            onVerify={verify}
            onResend={sendCode}
            onChangeEmail={() => setStep('email')}
          />
        ) : (
          <>
            {/* En celular este título se esconde: el título grande ya está arriba. */}
            <h1 {...stylex.props(ui.h1, st.formH1, st.ocultoEnCelular)}>
              Iniciar
              <br />
              <span {...stylex.props(ui.h1Span)}>sesión.</span>
            </h1>
            <button type="button" {...stylex.props(st.gbtnGoogle, st.googleCompacto)} onClick={google} disabled={busy}>
              {ico(I.google, st.gbtnGoogleIcon)}
              Continuar con Google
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
                void sendCode();
              }}
            >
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
              ¿Todavía no tenés acceso?{' '}
              <a href="/#lista" {...stylex.props(st.switchBtn)}>
                Anotate en la lista
              </a>
            </p>
          </>
        )}
        <div id="clerk-captcha" />
      </FormSide>
    </div>
  );
}
