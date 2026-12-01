'use client';
import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { I } from '@/lib/icons';
import { go } from '@/lib/routes';
import { ui } from '@/styles/ui';
import { submitRegistro } from './actions';
import BrandSide from './brand-side';
import { st } from './entry.styles';
import FormSide from './form-side';
import { ico } from './ico';

// Registro() crea la cuenta y lleva a la intro.
export default function Registro() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  return (
    <div {...stylex.props(st.split)}>
      <BrandSide
        lead="Del caaaos"
        accent="al orden."
        p="Conectá lo que ya ocupás. Orga lee, ordena y te dice cómo empezar."
      />
      <FormSide backTo="bienvenida">
        <h1 {...stylex.props(ui.h1, st.formH1)}>
          Creá tu
          <br />
          <span {...stylex.props(ui.h1Span)}>cuenta.</span>
        </h1>
        <button type="button" {...stylex.props(st.gbtnGoogle)} onClick={() => go('google')}>
          {ico(I.google, st.gbtnGoogleIcon)}
          Registrarte con Google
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
            submitRegistro(name, email, pass);
          }}
        >
          <input
            {...stylex.props(ui.inp)}
            placeholder="Tu nombre"
            autoComplete="given-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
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
            placeholder="Contraseña (mín. 6)"
            autoComplete="new-password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
          <button {...stylex.props(ui.wbtn, ui.wbtnFull)} type="submit">
            Crear cuenta
          </button>
        </form>
        <p {...stylex.props(st.switch)}>
          ¿Ya tenés cuenta?{' '}
          <button type="button" {...stylex.props(st.switchBtn)} onClick={() => go('iniciar-sesion')}>
            Iniciá sesión
          </button>
        </p>
      </FormSide>
    </div>
  );
}
