'use client';
/* =========================================================
   ORGAAA · LANDING · 8. FORMULARIO DE LISTA DE ESPERA
   Manda a POST /api/lista-espera y muestra "Sos el #N".
   - Los dos permisos (correo y WhatsApp) van separados y arrancan SIN marcar.
   - La fuente (?src=qr-evento) y las UTM salen de la URL con la que entró la persona.
   - "sitioWeb" es una trampa para bots: está escondido y una persona nunca lo llena.
   ========================================================= */
import { useEffect, useId, useState, type FormEvent } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Ink } from '@/components/sketch';
import { correoEnEspera } from '@/lib/acceso';
import { urlDelSitio } from '@/lib/sitio';
import { MQ } from '@/styles/media.stylex';
import { colors, fonts } from '@/styles/tokens.stylex';
import { ui } from '@/styles/ui';
import { st as base } from './landing.styles';
import { PERFILES } from './textos';

const st = stylex.create({
  caja: {
    marginTop: '36px',
    maxWidth: '560px',
  },
  form: { display: 'grid', gap: '16px' },
  campo: { display: 'grid', gap: '7px' },
  label: { fontSize: '14px', fontWeight: 500 },
  opcional: { color: colors.fa, fontWeight: 400 },
  error: { fontSize: '13px', color: '#ff8a7a' },
  inpError: { borderColor: 'rgba(255, 120, 100, 0.7)' },
  fieldset: { borderWidth: 0, padding: 0, margin: 0, display: 'grid', gap: '8px', minWidth: 0 },
  opciones: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' },
  opcion: {
    position: 'relative',
    display: 'grid',
    placeItems: 'center',
    minHeight: '50px',
    borderRadius: '16px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'rgba(255, 255, 255, 0.14)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    fontSize: '15px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background-color 0.15s, border-color 0.15s, color 0.15s',
    // Con teclado: el radio está escondido, así que se marca la opción entera.
    outline: { default: 'none', [stylex.when.descendant(':focus-visible')]: '2px solid #ef7a35' },
    outlineOffset: '2px',
  },
  opcionOn: { backgroundColor: colors.orange, borderColor: colors.orange, color: '#111' },
  // El radio real queda invisible pero se puede usar con teclado y lector de pantalla.
  radio: { position: 'absolute', opacity: 0, width: '1px', height: '1px' },
  permiso: {
    display: 'grid',
    gridTemplateColumns: '22px 1fr',
    gap: '12px',
    alignItems: 'start',
    fontSize: '14.5px',
    lineHeight: 1.45,
    color: colors.mu,
    cursor: 'pointer',
  },
  check: { width: '20px', height: '20px', marginTop: '1px', accentColor: colors.orange, cursor: 'pointer' },
  // Trampa para bots: fuera de la pantalla (no con display:none, que algunos bots detectan).
  trampa: { position: 'absolute', left: '-10000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' },
  enviar: { width: '100%', marginTop: '4px' },
  fine: { fontSize: '12.5px', color: colors.fa, lineHeight: 1.5 },
  aviso: { fontSize: '14px', color: '#ff8a7a' },

  /* ——— Listo ——— */
  listo: { marginTop: '36px', maxWidth: '560px', textAlign: 'center' },
  sos: { fontSize: '20px', color: colors.mu },
  numero: {
    display: 'inline-block',
    marginTop: '8px',
    marginBottom: '8px',
    paddingLeft: '18px',
    paddingRight: '18px',
    fontFamily: fonts.cond,
    fontVariationSettings: fonts.condVariation,
    fontWeight: 800,
    fontSize: { default: '104px', [MQ.desk]: '140px' },
    lineHeight: 1,
    color: colors.tx,
  },
  listoP: { fontSize: '16px', lineHeight: 1.5, color: colors.mu },
  compartir: { marginTop: '24px' },
  linkBtn: { textDecoration: 'none' },
});

type Respuesta = { posicion: number | null; yaEstaba: boolean };
type Campos = Partial<Record<'nombre' | 'email' | 'whatsapp' | 'perfil' | 'form', string>>;

// origenDeLaVisita() lee ?src= (o ?fuente=) y las utm_* de la URL actual.
function origenDeLaVisita() {
  const q = new URLSearchParams(window.location.search);
  const u = (k: string) => q.get('utm_' + k) || undefined;
  return {
    fuente: q.get('src') || q.get('fuente') || undefined,
    utm: { source: u('source'), medium: u('medium'), campaign: u('campaign'), content: u('content'), term: u('term') },
  };
}

export default function Formulario() {
  const id = useId();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [perfil, setPerfil] = useState('');
  const [permisoEmail, setPermisoEmail] = useState(false);
  const [permisoWa, setPermisoWa] = useState(false);
  const [sitioWeb, setSitioWeb] = useState('');
  const [mandando, setMandando] = useState(false);
  const [campos, setCampos] = useState<Campos>({});
  const [listo, setListo] = useState<Respuesta | null>(null);
  const [copiado, setCopiado] = useState(false);

  // Si alguien llegó desde "Todavía estás en lista de espera", ya sabemos su correo.
  useEffect(() => {
    const e = correoEnEspera();
    if (e) setEmail((x) => x || e);
  }, []);

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (mandando) return;
    const errores: Campos = {};
    if (!nombre.trim()) errores.nombre = 'Contanos tu nombre.';
    if (!/\S+@\S+\.\S+/.test(email.trim())) errores.email = 'Revisá tu correo.';
    if (!perfil) errores.perfil = 'Elegí una opción.';
    if (permisoWa && !whatsapp.trim()) errores.whatsapp = 'Para avisarte por WhatsApp necesitamos tu número.';
    setCampos(errores);
    if (Object.keys(errores).length) return;
    setMandando(true);
    try {
      const r = await fetch('/api/lista-espera', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre,
          email,
          whatsapp: whatsapp || undefined,
          perfil,
          consentimientoEmail: permisoEmail,
          consentimientoWhatsapp: permisoWa,
          sitioWeb,
          ...origenDeLaVisita(),
        }),
      });
      const d = (await r.json().catch(() => ({}))) as Partial<Respuesta> & { error?: string; campos?: Campos };
      if (r.ok) {
        setListo({ posicion: d.posicion ?? null, yaEstaba: !!d.yaEstaba });
        return;
      }
      if (r.status === 400 && d.campos) setCampos(d.campos);
      else setCampos({ form: d.error || 'Algo falló. Probá otra vez.' });
    } catch {
      setCampos({ form: 'No hay conexión. Probá otra vez.' });
    } finally {
      setMandando(false);
    }
  };

  const compartir = async () => {
    const url = (urlDelSitio() || window.location.origin) + '/?src=compartido';
    const datos = { title: 'Orga', text: 'Del caos, te ordenaaa. Anotate en la lista de espera de Orga:', url };
    try {
      if (navigator.share) {
        await navigator.share(datos);
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopiado(true);
    } catch {}
  };

  if (listo) {
    const primerNombre = nombre.trim().split(/\s+/)[0];
    return (
      <div {...stylex.props(st.listo)} role="status" aria-live="polite">
        {listo.posicion ? (
          <>
            <p {...stylex.props(st.sos)}>
              {listo.yaEstaba ? `${primerNombre}, ya estabas en la lista. Sos el` : `¡Listo, ${primerNombre}! Sos el`}
            </p>
            <Ink kind="circle" k={'landing-numero-' + listo.posicion} xstyle={st.numero}>
              #{listo.posicion}
            </Ink>
          </>
        ) : (
          <p {...stylex.props(st.sos)}>¡Listo, {primerNombre}!</p>
        )}
        <p {...stylex.props(st.listoP)}>
          {permisoEmail || permisoWa
            ? `Te avisamos ${permisoEmail && permisoWa ? 'por correo y por WhatsApp' : permisoWa ? 'por WhatsApp' : 'por correo'} apenas sea tu turno.`
            : 'Tu lugar quedó guardado.'}
        </p>
        <div {...stylex.props(st.compartir)}>
          <button type="button" {...stylex.props(ui.wbtn)} onClick={() => void compartir()}>
            {copiado ? 'Link copiado ✓' : 'Pasale el link a alguien'}
          </button>
        </div>
      </div>
    );
  }

  const err = (k: keyof Campos) =>
    campos[k] ? (
      <span id={`${id}-${k}-e`} {...stylex.props(st.error)}>
        {campos[k]}
      </span>
    ) : null;
  const aria = (k: keyof Campos) => ({ 'aria-invalid': !!campos[k] || undefined, 'aria-describedby': campos[k] ? `${id}-${k}-e` : undefined });

  return (
    <div {...stylex.props(st.caja)}>
      <form {...stylex.props(st.form)} onSubmit={enviar} noValidate>
        <div {...stylex.props(st.campo)}>
          <label htmlFor={`${id}-nombre`} {...stylex.props(st.label)}>
            Tu nombre
          </label>
          <input
            id={`${id}-nombre`}
            {...stylex.props(ui.inp, !!campos.nombre && st.inpError)}
            autoComplete="name"
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            {...aria('nombre')}
          />
          {err('nombre')}
        </div>
        <div {...stylex.props(st.campo)}>
          <label htmlFor={`${id}-email`} {...stylex.props(st.label)}>
            Tu correo
          </label>
          <input
            id={`${id}-email`}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="off"
            maxLength={254}
            {...stylex.props(ui.inp, !!campos.email && st.inpError)}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            {...aria('email')}
          />
          {err('email')}
        </div>
        <div {...stylex.props(st.campo)}>
          <label htmlFor={`${id}-wa`} {...stylex.props(st.label)}>
            Tu WhatsApp <span {...stylex.props(st.opcional)}>(opcional, con código de país)</span>
          </label>
          <input
            id={`${id}-wa`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+503 7000 0000"
            maxLength={30}
            {...stylex.props(ui.inp, !!campos.whatsapp && st.inpError)}
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            {...aria('whatsapp')}
          />
          {err('whatsapp')}
        </div>
        <fieldset {...stylex.props(st.fieldset)} {...aria('perfil')}>
          <legend {...stylex.props(st.label)}>¿Estudiás, trabajás o las dos?</legend>
          <div {...stylex.props(st.opciones)}>
            {PERFILES.map((p) => (
              <label key={p.k} {...stylex.props(st.opcion, perfil === p.k && st.opcionOn)}>
                <input
                  type="radio"
                  name="perfil"
                  value={p.k}
                  checked={perfil === p.k}
                  onChange={() => setPerfil(p.k)}
                  {...stylex.props(st.radio)}
                />
                {p.t}
              </label>
            ))}
          </div>
          {err('perfil')}
        </fieldset>
        <label {...stylex.props(st.permiso)}>
          <input type="checkbox" checked={permisoEmail} onChange={(e) => setPermisoEmail(e.target.checked)} {...stylex.props(st.check)} />
          Quiero que me escriban por correo cuando sea mi turno y con novedades de Orga.
        </label>
        <label {...stylex.props(st.permiso)}>
          <input type="checkbox" checked={permisoWa} onChange={(e) => setPermisoWa(e.target.checked)} {...stylex.props(st.check)} />
          Quiero que me avisen por WhatsApp cuando sea mi turno.
        </label>
        <div {...stylex.props(st.trampa)} aria-hidden="true">
          <label>
            Sitio web
            <input tabIndex={-1} autoComplete="off" value={sitioWeb} onChange={(e) => setSitioWeb(e.target.value)} name="sitio_web" />
          </label>
        </div>
        {campos.form ? (
          <p {...stylex.props(st.aviso)} role="alert">
            {campos.form}
          </p>
        ) : null}
        <button type="submit" {...stylex.props(base.cta, st.enviar)} disabled={mandando}>
          {mandando ? 'Anotándote…' : 'Unirme a la lista de espera'}
        </button>
        <p {...stylex.props(st.fine)}>
          Usamos tus datos solo para la lista de espera de Orga. Nada de spam.
        </p>
      </form>
    </div>
  );
}
