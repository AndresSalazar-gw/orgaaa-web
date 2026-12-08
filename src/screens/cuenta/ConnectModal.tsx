'use client';
import * as stylex from '@stylexjs/stylex';
import AppLogo from '@/components/AppLogo';
import { CONNECT, SRC } from '@/lib/data';
import { useS } from '@/state/store';
import type { SrcKey } from '@/state/types';
import { closeAll, useUI } from '@/state/ui';
import { ui } from '@/styles/ui';
import { allow, disconnect, pick } from './actions';
import { st } from './cuenta.styles';
import QrSvg from './qr-svg';
import VincularWhatsapp from './vincular-whatsapp';

// isSrc() comprueba que k es una app conocida (wa, slack…).
function isSrc(k: string): k is SrcKey {
  return k in SRC;
}

// ConnectModal() simula la pantalla de permisos (OAuth) o el número de Orga (WhatsApp).
export default function ConnectModal({ k }: { k: string }) {
  const s = useS();
  const waReal = useUI((u) => u.wa.modo === 'real');
  const c = CONNECT[k];
  if (!c || !isSrc(k)) return null;

  // Con sesión (WhatsApp real): vincular el número de verdad con un código.
  if (c.how === 'number' && waReal) return <VincularWhatsapp />;

  // Sin sesión (demo): el número y el QR de mentira, como siempre.
  if (c.how === 'number') {
    return (
      <div>
        {/* Logos reales: la app y Orga, unidos por una rayita. */}
        <div {...stylex.props(st.oauthApps)}>
          <AppLogo k="wa" size="lg" />
          <span {...stylex.props(st.dash)} />
          <AppLogo k="voz" size="lg" />
        </div>
        <h3 {...stylex.props(st.oauthH3)}>Orga en WhatsApp</h3>
        <p {...stylex.props(st.who)}>{c.note}</p>
        <div {...stylex.props(st.waqr)}>
          <div {...stylex.props(st.qr)}>
            <QrSvg />
          </div>
          <div>
            <span {...stylex.props(ui.label)}>Guardá este número</span>
            <br />
            <b {...stylex.props(st.waqrB)}>+503 7000 0RGA</b>
            <br />
            <span {...stylex.props(ui.label)}>Escribile, reenviale o mandale audios.</span>
          </div>
        </div>
        <div {...stylex.props(st.scopes)}>
          <div {...stylex.props(st.scope)}>
            <span {...stylex.props(st.ck, st.ckOn)}>✓</span>
            <span>
              Leer lo que vos le mandés<small {...stylex.props(st.scopeSmall)}>Mensajes, reenvíos y audios</small>
            </span>
          </div>
          <div {...stylex.props(st.scope)}>
            <span {...stylex.props(st.ck, st.ckOn)}>✓</span>
            <span>
              Mandarte tu resumen diario<small {...stylex.props(st.scopeSmall)}>Podés pausarlo cuando querás</small>
            </span>
          </div>
        </div>
        <div {...stylex.props(st.acts)}>
          <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={closeAll}>
            Cerrar
          </button>
          <button type="button" {...stylex.props(ui.wbtn)} onClick={() => allow('wa')}>
            {s.sources.wa ? 'Listo' : 'Ya lo guardé'}
          </button>
        </div>
        {s.sources.wa ? (
          <button type="button" {...stylex.props(st.reset)} onClick={() => disconnect('wa')}>
            Desconectar
          </button>
        ) : null}
      </div>
    );
  }

  if (c.how === 'soon') {
    return (
      <div>
        <h3 {...stylex.props(st.oauthH3)}>{SRC[k].name}</h3>
        <p {...stylex.props(st.who)}>{c.note || c.desc}</p>
        <p {...stylex.props(ui.fine)}>{c.fase}</p>
        <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={closeAll}>
          Cerrar
        </button>
      </div>
    );
  }

  const picks = s.picks[k] || [];
  const scopes = c.scopes ?? [];

  return (
    <div>
      {/* Logos reales: la app y Orga, unidos por una rayita. */}
      <div {...stylex.props(st.oauthApps)}>
        <AppLogo k="voz" size="lg" />
        <span {...stylex.props(st.dash)} />
        <AppLogo k={k} size="lg" />
      </div>
      <h3 {...stylex.props(st.oauthH3)}>
        ORGAAA quiere acceder
        <br />
        a tu {SRC[k].name}
      </h3>
      <p {...stylex.props(st.who)}>
        {s.profile.email || 'andrea.m@gmail.com'} · pantalla de {c.by}
      </p>
      <div {...stylex.props(st.scopes)}>
        {scopes.map(([a, b]) => (
          <div key={a} {...stylex.props(st.scope)}>
            <span {...stylex.props(st.ck, st.ckOn)}>✓</span>
            <span>
              {a}
              <small {...stylex.props(st.scopeSmall)}>{b}</small>
            </span>
          </div>
        ))}
      </div>
      {c.pick ? (
        <>
          <p {...stylex.props(st.qlab, st.qlabPick)}>Elegí qué puede leer</p>
          <div {...stylex.props(st.scopes, st.scopesTight)}>
            {c.pick.map((p) => {
              const on = picks.includes(p);
              return (
                <button type="button" key={p} {...stylex.props(st.scope)} onClick={() => pick(k, p)}>
                  <span {...stylex.props(st.ck, on && st.ckOn)}>{on ? '✓' : ''}</span>
                  <span>{p}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
      <div {...stylex.props(st.acts)}>
        <button type="button" {...stylex.props(ui.gbtn, ui.glass)} onClick={closeAll}>
          Cancelar
        </button>
        <button type="button" {...stylex.props(ui.wbtn)} onClick={() => allow(k)}>
          Permitir
        </button>
      </div>
      {s.sources[k] ? (
        <button type="button" {...stylex.props(st.reset)} onClick={() => disconnect(k)}>
          Desconectar {SRC[k].name}
        </button>
      ) : null}
      <p {...stylex.props(ui.fine)}>Demo: en la versión real esta pantalla la muestra {c.by}.</p>
    </div>
  );
}
