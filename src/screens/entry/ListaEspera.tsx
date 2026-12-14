'use client';
import { useEffect, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { correoEnEspera } from '@/lib/acceso';
import { go } from '@/lib/routes';
import { ui } from '@/styles/ui';
import BrandSide from './brand-side';
import { st } from './entry.styles';
import FormSide from './form-side';

// El botón es un link (va a la landing): sin subrayado.
const local = stylex.create({ link: { textDecoration: 'none' } });

// ListaEspera() aparece cuando alguien inicia sesión con un correo que todavía no tiene acceso
// (el registro público está cerrado). Lo manda a anotarse en la landing.
export default function ListaEspera() {
  // El correo se lee recién en el navegador (sessionStorage).
  const [email, setEmail] = useState('');
  useEffect(() => setEmail(correoEnEspera()), []);

  return (
    <div {...stylex.props(st.split, st.splitCompacto)}>
      <BrandSide
        lead="Ya casi"
        accent="te toca."
        p="Orga está abierta por ahora solo para el equipo. Anotate y te avisamos apenas sea tu turno."
        compacto={{ backTo: 'bienvenida', pCelular: 'Anotate y te avisamos apenas sea tu turno.' }}
      />
      <FormSide backTo="bienvenida" compacto>
        <h1 {...stylex.props(ui.h1, st.formH1)}>
          Todavía estás
          <br />
          <span {...stylex.props(ui.h1Span)}>en lista de espera.</span>
        </h1>
        <p {...stylex.props(st.sent)}>
          {email ? (
            <>
              <b>{email}</b> todavía no tiene acceso a Orga.{' '}
            </>
          ) : null}
          Estamos abriendo de a poco para que todo ande bien.
        </p>
        <div {...stylex.props(st.stack, st.formCompacto)}>
          <a href="/#lista" {...stylex.props(ui.wbtn, ui.wbtnFull, st.botonCompacto, local.link)}>
            Anotarme en la lista de espera
          </a>
        </div>
        <p {...stylex.props(st.switch, st.switchCompacto)}>
          ¿Sos del equipo?{' '}
          <button type="button" {...stylex.props(st.switchBtn)} onClick={() => go('iniciar-sesion')}>
            Probá con otro correo
          </button>
        </p>
      </FormSide>
    </div>
  );
}
