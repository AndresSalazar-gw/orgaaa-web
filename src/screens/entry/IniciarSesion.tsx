'use client';
import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { useS } from '@/state/store';
import { ui } from '@/styles/ui';
import { loginGoogle, submitLogin } from './actions';
import BrandSide from './brand-side';
import { st } from './entry.styles';
import FormSide from './form-side';
import { ico } from './ico';

// IniciarSesion() entra con Google o con correo. El formulario se valida en actions.
export default function IniciarSesion() {
  const saved = useS((s) => s.profile.email);
  const [email, setEmail] = useState(saved);
  const [pass, setPass] = useState('');
  return (
    <div {...stylex.props(st.split)}>
      <BrandSide
        lead="Hola de"
        accent="nuevo."
        p="Tu día ya está ordenado. Entrá y empezá por lo primero."
      />
      <FormSide backTo="bienvenida">
        <h1 {...stylex.props(ui.h1, st.formH1)}>
          Iniciar
          <br />
          <span {...stylex.props(ui.h1Span)}>sesión.</span>
        </h1>
        <button type="button" {...stylex.props(st.gbtnGoogle)} onClick={loginGoogle}>
          {ico(I.google, st.gbtnGoogleIcon)}
          Continuar con Google
        </button>
        <div {...stylex.props(st.or)}>
          <span {...stylex.props(st.orLine)} />
          o con tu correo
          <span {...stylex.props(st.orLine)} />
        </div>
        <form
          {...stylex.props(st.stack)}
          onSubmit={(e) => {
            e.preventDefault();
            submitLogin(email, pass);
          }}
        >
          <input
            {...stylex.props(ui.inp)}
            type="email"
            placeholder="Correo"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            {...stylex.props(ui.inp)}
            type="password"
            placeholder="Contraseña"
            autoComplete="current-password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
          <button {...stylex.props(ui.wbtn, ui.wbtnFull)} type="submit">
            Entrar
          </button>
        </form>
        <p {...stylex.props(st.switch)}>
          ¿No tenés cuenta?{' '}
          <button type="button" {...stylex.props(st.switchBtn)} onClick={() => go('registro')}>
            Registrate
          </button>
        </p>
      </FormSide>
    </div>
  );
}
