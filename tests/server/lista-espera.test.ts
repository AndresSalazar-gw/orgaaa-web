// @vitest-environment node
/* Pruebas de la lista de espera y del acceso cerrado: validación, dedupe, posición, trampa para bots,
   límite por IP, CSV a prueba de fórmulas y export solo para admins.
   La base y Clerk se reemplazan por dobles: no hay red ni base real. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NewWaitlist, Waitlist } from '@/server/db/schema';
import { correoPermitido, esAdmin, listaDeCorreos } from '@/server/acceso';
import { anotar, celda, csvDeLista, leerAnotacion, type ListaEsperaRepo } from '@/server/lista-espera/servicio';

/* ---------- repositorio en memoria ---------- */
function repoEnMemoria() {
  const filas: Waitlist[] = [];
  let t = Date.parse('2026-12-17T20:00:00Z');
  const repo: ListaEsperaRepo = {
    async insertarSiNoExiste(f: NewWaitlist) {
      if (filas.some((x) => x.email === f.email)) return false;
      filas.push({
        id: 'id' + filas.length,
        whatsapp: null,
        consentimientoEmail: false,
        consentimientoWhatsapp: false,
        fuente: null,
        utmSource: null,
        utmMedium: null,
        utmCampaign: null,
        utmContent: null,
        utmTerm: null,
        ...f,
        createdAt: new Date((t += 1000)),
      } as Waitlist);
      return true;
    },
    async posicionDe(email) {
      const i = filas.findIndex((x) => x.email === email);
      return i < 0 ? null : i + 1;
    },
    async listar() {
      return [...filas];
    },
  };
  return { repo, filas };
}

const base = { nombre: 'Sofía', email: '  Sofia@Ejemplo.COM ', perfil: 'estudia' };
const fila = (c: unknown) => {
  const r = leerAnotacion(c);
  if ('error' in r) throw new Error(JSON.stringify(r.campos));
  return r;
};

describe('leerAnotacion()', () => {
  it('normaliza el correo y deja los consentimientos sin marcar por defecto', () => {
    const r = fila(base);
    expect(r.fila.email).toBe('sofia@ejemplo.com');
    expect(r.fila.consentimientoEmail).toBe(false);
    expect(r.fila.consentimientoWhatsapp).toBe(false);
    expect(r.esBot).toBe(false);
  });

  it('guarda fuente y UTM, y el WhatsApp en formato internacional', () => {
    const r = fila({ ...base, whatsapp: '+503 7000-0000', fuente: 'qr-evento', utm: { source: 'qr', campaign: 'evento-17-dic' } });
    expect(r.fila.whatsapp).toBe('+50370000000');
    expect(r.fila.fuente).toBe('qr-evento');
    expect(r.fila.utmSource).toBe('qr');
    expect(r.fila.utmCampaign).toBe('evento-17-dic');
    expect(r.fila.utmMedium).toBeNull();
  });

  it('rechaza datos inválidos con un mensaje por campo', () => {
    const r = leerAnotacion({ nombre: '', email: 'no-es-correo', perfil: 'jubilado' });
    expect('error' in r && Object.keys(r.campos).sort()).toEqual(['email', 'nombre', 'perfil']);
    const w = leerAnotacion({ ...base, whatsapp: '12' });
    expect('error' in w && w.campos.whatsapp).toBeTruthy();
  });

  it('no acepta permiso de WhatsApp sin número', () => {
    const r = leerAnotacion({ ...base, consentimientoWhatsapp: true });
    expect('error' in r && r.campos.whatsapp).toBeTruthy();
  });

  it('marca como bot a quien llena el campo escondido', () => {
    expect(fila({ ...base, sitioWeb: 'http://spam' }).esBot).toBe(true);
  });
});

describe('anotar()', () => {
  it('da la posición por orden de llegada y no duplica el mismo correo', async () => {
    const { repo, filas } = repoEnMemoria();
    expect(await anotar(repo, fila(base).fila)).toEqual({ posicion: 1, yaEstaba: false });
    expect(await anotar(repo, fila({ ...base, email: 'diego@ejemplo.com' }).fila)).toEqual({ posicion: 2, yaEstaba: false });
    expect(await anotar(repo, fila({ ...base, email: 'SOFIA@ejemplo.com' }).fila)).toEqual({ posicion: 1, yaEstaba: true });
    expect(filas).toHaveLength(2);
  });
});

describe('CSV', () => {
  it('neutraliza fórmulas y escapa comas y comillas', () => {
    expect(celda('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(celda('-1+2')).toBe("'-1+2");
    expect(celda('Pérez, Ana')).toBe('"Pérez, Ana"');
    expect(celda('+50370000000', { texto: false })).toBe('+50370000000');
    expect(celda(null)).toBe('');
  });

  it('tiene encabezado y una línea por persona con su posición', async () => {
    const { repo } = repoEnMemoria();
    await anotar(repo, fila({ ...base, consentimientoEmail: true }).fila);
    const csv = csvDeLista(await repo.listar());
    const [enc, l1] = csv.trim().split('\r\n');
    expect(enc.split(',')[0]).toBe('posicion');
    expect(l1.startsWith('1,Sofía,sofia@ejemplo.com,,estudia,si,no,')).toBe(true);
  });
});

describe('acceso cerrado', () => {
  const env = { ORGA_CORREOS_PERMITIDOS: ' Ana@orga.app, beto@orga.app;  ', ORGA_ADMINS: 'jefa@orga.app' };
  it('lee la lista separada por comas, sin importar mayúsculas ni espacios', () => {
    expect([...listaDeCorreos(env.ORGA_CORREOS_PERMITIDOS)]).toEqual(['ana@orga.app', 'beto@orga.app']);
  });
  it('permite a los de la lista y a los admins; el resto queda afuera', () => {
    expect(correoPermitido('ANA@orga.app', env)).toBe(true);
    expect(correoPermitido('jefa@orga.app', env)).toBe(true);
    expect(correoPermitido('otro@gmail.com', env)).toBe(false);
    expect(correoPermitido(null, env)).toBe(false);
    expect(esAdmin('ana@orga.app', env)).toBe(false);
  });
  it('sin variables no entra nadie', () => {
    expect(correoPermitido('ana@orga.app', {})).toBe(false);
  });
});

/* ---------- rutas ---------- */
const sesion = vi.hoisted(() => ({ userId: null as string | null, email: null as string | null }));
vi.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: sesion.userId }),
  currentUser: async () =>
    sesion.email ? { primaryEmailAddress: { emailAddress: sesion.email, verification: { status: 'verified' } } } : null,
}));
vi.mock('@/server/db/client', () => ({ getDb: () => ({}), SinBaseError: class extends Error {} }));
const mem = vi.hoisted(() => ({ repo: null as unknown }));
vi.mock('@/server/lista-espera/repo', () => ({ listaEsperaRepoDrizzle: () => mem.repo }));

const ruta = await import('../../app/api/lista-espera/route');
const csv = await import('../../app/api/admin/lista-espera.csv/route');

const post = (body: unknown, ip = '1.1.1.1') =>
  ruta.POST(
    new Request('http://x/api/lista-espera', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

describe('POST /api/lista-espera', () => {
  let filas: Waitlist[];
  beforeEach(() => {
    const m = repoEnMemoria();
    mem.repo = m.repo;
    filas = m.filas;
  });

  it('anota y responde la posición; la segunda vez responde ok con la misma', async () => {
    const r1 = await post(base, '2.2.2.1');
    expect(r1.status).toBe(200);
    expect(await r1.json()).toEqual({ ok: true, posicion: 1, yaEstaba: false });
    const r2 = await post(base, '2.2.2.1');
    expect(await r2.json()).toEqual({ ok: true, posicion: 1, yaEstaba: true });
  });

  it('400 con errores por campo; JSON roto también es 400', async () => {
    const r = await post({ nombre: 'x' }, '2.2.2.2');
    expect(r.status).toBe(400);
    expect((await r.json()).campos.email).toBeTruthy();
    expect((await post('{roto', '2.2.2.2')).status).toBe(400);
  });

  it('al bot le dice que sí pero no guarda nada', async () => {
    const r = await post({ ...base, sitioWeb: 'spam.com' }, '2.2.2.3');
    expect(r.status).toBe(200);
    expect(filas).toHaveLength(0);
  });

  it('frena a una IP que insiste (429) sin frenar a otra', async () => {
    let ultimo = 200;
    for (let i = 0; i < 21; i++) ultimo = (await post({ nombre: 'x' }, '9.9.9.9')).status;
    expect(ultimo).toBe(429);
    expect((await post(base, '8.8.8.8')).status).toBe(200);
  });
});

describe('GET /api/admin/lista-espera.csv', () => {
  beforeEach(() => {
    mem.repo = repoEnMemoria().repo;
    process.env.ORGA_ADMINS = 'jefa@orga.app';
    sesion.userId = null;
    sesion.email = null;
  });

  it('sin sesión 401; con sesión que no es admin 403', async () => {
    expect((await csv.GET()).status).toBe(401);
    sesion.userId = 'user_1';
    sesion.email = 'otro@gmail.com';
    expect((await csv.GET()).status).toBe(403);
  });

  it('a un admin le baja el CSV sin caché', async () => {
    sesion.userId = 'user_jefa';
    sesion.email = 'Jefa@orga.app';
    const r = await csv.GET();
    expect(r.status).toBe(200);
    expect(r.headers.get('Content-Type')).toContain('text/csv');
    expect(r.headers.get('Cache-Control')).toBe('no-store');
    expect((await r.text()).replace('﻿', '').startsWith('posicion,nombre,email')).toBe(true);
  });
});
