'use client';
import * as stylex from '@stylexjs/stylex';
import { HandleSSOCallback } from '@clerk/nextjs';
import { finishAuth } from '@/lib/auth';
import { go } from '@/lib/routes';
import { toast } from '@/state/ui';
import { ui } from '@/styles/ui';
import BrandSide from './brand-side';
import { st } from './entry.styles';
import FormSide from './form-side';

// SsoCallback() es la parada al volver de Google: Clerk termina la sesión y seguimos.
export default function SsoCallback() {
  return (
    <div {...stylex.props(st.split)}>
      <BrandSide lead="Un toque" accent="y listo." p="Estamos terminando de entrar con tu cuenta de Google." />
      <FormSide>
        <h1 {...stylex.props(ui.h1, st.formH1)}>
          Entrando
          <br />
          <span {...stylex.props(ui.h1Span)}>con Google.</span>
        </h1>
        <div {...stylex.props(st.wait)} role="status">
          <span {...stylex.props(st.waitDot)} />
          Un segundo…
        </div>
        <HandleSSOCallback
          navigateToApp={finishAuth('hoy')}
          navigateToSignIn={() => {
            toast('Falta un paso. Probá con tu correo.');
            go('iniciar-sesion');
          }}
          navigateToSignUp={() => {
            toast('No pudimos crear la cuenta con Google. Probá con tu correo.');
            go('registro');
          }}
        />
      </FormSide>
    </div>
  );
}
