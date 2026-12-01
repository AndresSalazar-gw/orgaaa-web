import type { AppState, SrcKey } from '@/state/types';

// Cómo se conecta cada app: 'number' = número de Orga · 'oauth' = permisos · 'soon' = fase futura.
export interface ConnectInfo {
  how: 'number' | 'oauth' | 'soon';
  fase: string;
  by?: string;
  desc: string;
  note?: string;
  scopes?: [string, string][];
  pick?: string[] | null;
}
// Mensaje que se simula con "Simular mensaje".
export interface SimMsg {
  src: SrcKey;
  from: string;
  chat: string;
  gist: string;
  task: { title: string; due: string; day: number; prio: number; min: number; start: string };
}

/* =========================================================
   ORGAAA · DATOS
   Datos de ejemplo (demo) y textos fijos de la app.
   Cuando haya backend, seed() se reemplaza por lo que venga de la API.
   ========================================================= */
// Nombre con el que se guarda todo en localStorage.
export const KEY = 'orgaaa_web_v1';

/* Fuentes de donde llegan las tareas */
// Objeto con cada app: nombre, abreviatura y color. Se usa en toda la app con SRC.wa, SRC.slack, etc.
export const SRC: Record<SrcKey, { name: string; short: string; color: string }> = {
  wa: { name: 'WhatsApp', short: 'WA', color: '#25D366' },
  slack: { name: 'Slack', short: 'SL', color: '#611F69' },
  gcal: { name: 'Calendar', short: 'GC', color: '#1A73E8' },
  notion: { name: 'Notion', short: 'NO', color: '#3a3a3a' },
  gmail: { name: 'Gmail', short: 'GM', color: '#EA4335' },
  voz: { name: 'Hey Orga', short: '✳', color: '#EF7A35' },
};

/* Cómo se conecta cada app (lo que ve el usuario al tocar "Conectar") */
// how: 'number' = número de Orga (WhatsApp) · 'oauth' = pantalla de permisos de la app · 'soon' = fase futura.
// scopes = permisos que se piden · pick = lo que el usuario elige que Orga pueda leer.
export const CONNECT: Record<string, ConnectInfo> = {
  wa: {
    how: 'number',
    fase: 'Lanzamiento',
    desc: 'Reenviale mensajes o audios al número de Orga.',
    note: 'WhatsApp no deja leer tus chats. Vos decidís qué le mandás.',
  },
  gcal: {
    how: 'oauth',
    fase: 'Lanzamiento',
    by: 'Google',
    desc: 'Lee tus eventos para armar tu día.',
    scopes: [
      ['Ver tus eventos', 'Solo lectura'],
      ['Ver tus calendarios', 'Para elegir cuáles'],
    ],
    pick: null,
  },
  slack: {
    how: 'oauth',
    fase: 'Fase 2',
    by: 'Slack',
    desc: 'Lee los canales que elijás y cuando te mencionan.',
    scopes: [
      ['Ver mensajes de canales elegidos', 'Solo esos canales'],
      ['Ver cuando te mencionan', '@vos'],
    ],
    pick: ['#contenido', '#clientes', '#general', 'DM Diego'],
  },
  notion: {
    how: 'oauth',
    fase: 'Fase 2',
    by: 'Notion',
    desc: 'Lee solo las páginas que elegís.',
    scopes: [['Leer páginas elegidas', 'Nada más']],
    pick: ['Investigación UMH', 'Pendientes Homi', 'Ideas', 'Lecturas'],
  },
  gmail: {
    how: 'soon',
    fase: 'Fase 3',
    desc: 'Leer correos importantes.',
    note: 'Google pide una auditoría de seguridad para leer correos. Llega después.',
  },
};

// Colores para avatares.
export const AVC = ['#EF7A35', '#D8F35B', '#FF6FCF', '#FFE45C', '#8FE0A6', '#7FB8FF'];
// Horas posibles del resumen diario: [id, texto].
export const DIGEST: [string, string][] = [
  ['7am', '7:00 a. m.'],
  ['12pm', 'Mediodía'],
  ['8pm', '8:00 p. m.'],
  ['2x', '2 al día'],
];

/* Estado inicial de la demo */
// seed() devuelve el estado inicial completo. Es una función para poder 'reiniciar la demo' cuando queramos.
export function seed(): AppState {
  return {
    v: 1,
    authed: false, // ¿ya pasó por login/registro?
    onboarded: false, // ¿ya terminó Crear perfil?
    introI: 0,
    pfI: 0,
    profile: { name: '', email: '', rubro: '', uso: [], apps: ['wa', 'gcal'], fuente: '' },
    ws: 'todo',
    view: 'cards',
    acctOpen: false,
    nw: null,
    out: 'wa',
    digest: '7am',
    calDay: 0,
    recapI: 0,
    showMore: false,
    closed: 0,
    simIdx: 0,
    focus: null,
    workspaces: [
      {
        id: 'u',
        name: 'La U',
        icon: 'U',
        color: '#7FB8FF',
        type: 'La U',
        channels: ['Investigación UMH', 'Aula virtual'],
        people: ['Graciela', 'Caleb', 'Christopher'],
        keywords: ['prototipo', 'parcial', 'profe', 'avance', 'encuesta', 'ensayo'],
        time: ['Noches'],
      },
      {
        id: 'trabajo',
        name: 'Trabajo · Homi',
        icon: 'T',
        color: '#EF7A35',
        type: 'Trabajo',
        channels: ['#contenido', '#clientes', 'DM Diego'],
        people: ['Carla', 'Diego'],
        keywords: ['cliente', 'cotización', 'reel', 'Torre Vista'],
        time: ['Mañanas'],
      },
      {
        id: 'personal',
        name: 'Personal',
        icon: 'P',
        color: '#D8F35B',
        type: 'Personal',
        channels: ['Chat contigo', 'Familia'],
        people: ['Mamá'],
        keywords: ['pagar', 'comprar', 'cumple', 'dentista', 'tarjeta'],
        time: ['Fines de semana'],
      },
    ],
    // Conexiones: true = conectado
    sources: { wa: true, gcal: true, slack: true, notion: false, gmail: false },
    picks: { slack: ['#contenido', '#clientes', 'DM Diego'], notion: [] },
    hist: {
      done: ['Daily Homi', 'Encuesta enviada', 'Llamar al banco', 'Subir fotos Torre Vista', 'Leer cap. 3'],
      missed: ['Gym martes', 'Responder a Christopher'],
    },
    // day = días desde hoy (0 hoy, 1 mañana…). Sirve para la vista Semana.
    tasks: [
      {
        id: 't1',
        ws: 'u',
        title: 'Pantallas del prototipo',
        src: 'wa',
        from: 'Graciela',
        chat: 'Investigación UMH',
        due: 'Jue',
        day: 1,
        prio: 1,
        ord: 0,
        min: 90,
        start: 'Abrí Figma. Solo la pantalla Hoy, en gris.',
      },
      {
        id: 't2',
        ws: 'trabajo',
        title: 'Cotización Ruiz',
        src: 'slack',
        from: 'Diego',
        chat: 'DM Diego',
        due: 'Hoy',
        day: 0,
        prio: 1,
        ord: 1,
        min: 20,
        start: 'Duplicá la última y cambiá nombre y monto.',
      },
      {
        id: 't3',
        ws: 'trabajo',
        title: 'Reels Torre Vista',
        src: 'slack',
        from: 'Carla',
        chat: '#contenido',
        due: 'Vie',
        day: 2,
        prio: 1,
        ord: 2,
        min: 120,
        start: 'Solo ordená los clips del primer reel.',
      },
      {
        id: 't4',
        ws: 'personal',
        title: 'Pagar internet',
        src: 'wa',
        from: 'Mamá',
        chat: 'Familia',
        due: 'Antes del 20',
        day: 0,
        prio: 2,
        ord: 3,
        min: 5,
        start: 'Abrí la app del banco. Son 3 minutos.',
      },
      {
        id: 't5',
        ws: 'u',
        title: 'Leer cap. 4 Kotler',
        src: 'notion',
        from: 'Lecturas',
        chat: 'Lecturas',
        due: 'Lun',
        day: 5,
        prio: 3,
        ord: 5,
        min: 40,
        start: 'Leé solo subtítulos y resumen final.',
      },
      {
        id: 't6',
        ws: 'personal',
        title: 'Regalo de Sofi',
        src: 'voz',
        from: 'Vos',
        due: 'Sáb',
        day: 3,
        prio: 2,
        ord: 4,
        min: 30,
        start: 'Preguntale a su hermana qué quiere.',
      },
      {
        id: 't7',
        ws: 'personal',
        title: 'Comprar tinta',
        src: 'wa',
        from: 'Vos',
        chat: 'Chat contigo',
        due: 'Mañana',
        day: 1,
        prio: 3,
        ord: 6,
        min: 15,
        moved: true,
        start: 'Pedila en línea desde el celular.',
      },
    ],
    events: [
      { d: 0, t: '9:00', title: 'Daily Homi', src: 'gcal', ws: 'trabajo' },
      { d: 0, t: '18:00', title: 'Clase Inv. de Mercados', src: 'gcal', ws: 'u' },
      { d: 1, t: '10:00', title: 'Revisión con el profe', src: 'gcal', ws: 'u' },
      { d: 2, t: '15:00', title: 'Entrega reels', src: 'slack', ws: 'trabajo' },
      { d: 3, t: '11:00', title: 'Almuerzo con Chris', src: 'gcal', ws: 'personal' },
      { d: 3, t: '16:00', title: 'Cumple de Sofi', src: 'wa', ws: 'personal' },
      { d: 5, t: '9:00', title: 'Presentación prototipo', src: 'gcal', ws: 'u' },
    ],
    inbox: [
      {
        id: 'm1',
        src: 'wa',
        from: 'Graciela',
        chat: 'Investigación UMH',
        time: '4:52 p. m.',
        gist: '¿Podés armar las pantallas para el jueves?',
        taskId: 't1',
      },
      {
        id: 'm2',
        src: 'slack',
        from: 'Diego',
        chat: 'DM Diego',
        time: '3:30 p. m.',
        gist: 'Ruiz espera la cotización hoy',
        taskId: 't2',
      },
      {
        id: 'm3',
        src: 'slack',
        from: 'Carla',
        chat: '#contenido',
        time: '11:05 a. m.',
        gist: 'Los 3 reels para el viernes',
        taskId: 't3',
      },
      {
        id: 'm4',
        src: 'wa',
        from: 'Mamá',
        chat: 'Familia',
        time: '9:40 a. m.',
        gist: 'Pagá el internet antes del 20',
        taskId: 't4',
      },
    ],
  };
}

/* Mensajes que se simulan con "Simular mensaje" (el último no tiene pistas: Orga pregunta) */
// Mensajes de prueba para 'Simular mensaje'. Cada uno trae la tarea que Orga debería sacar.
export const SIM: SimMsg[] = [
  {
    src: 'wa',
    from: 'Caleb',
    chat: 'Investigación UMH',
    gist: '¿Me pasás la encuesta en Excel hoy?',
    task: {
      title: 'Encuesta a Caleb',
      due: 'Hoy',
      day: 0,
      prio: 1,
      min: 5,
      start: 'Buscala en Drive y mandala ya.',
    },
  },
  {
    src: 'slack',
    from: 'Carla',
    chat: '#contenido',
    gist: 'El reel 1 sale mañana temprano',
    task: {
      title: 'Terminar reel 1',
      due: 'Mañana',
      day: 1,
      prio: 1,
      min: 60,
      start: 'Exportá una versión rápida.',
    },
  },
  {
    src: 'wa',
    from: 'Andrés',
    chat: 'Andrés',
    gist: '¿Me ayudás con lo del viernes?',
    task: {
      title: 'Ayudar a Andrés',
      due: 'Vie',
      day: 2,
      prio: 2,
      min: 30,
      start: 'Preguntale qué necesita exactamente.',
    },
  },
  {
    src: 'gcal',
    from: 'Christopher',
    chat: 'Clases',
    gist: 'Revisión con el profe, vie 10:00',
    task: {
      title: 'Dudas para el profe',
      due: 'Vie',
      day: 2,
      prio: 2,
      min: 15,
      start: 'Anotá solo 3 preguntas.',
    },
  },
];

// Consejos de respaldo cuando no hay IA.
export const CANNED = [
  'Poné 10 minutos y hacé lo más feo primero.',
  'Abrí el archivo y escribí solo el título.',
  'Hacé el paso de 2 minutos. Ya.',
  'Avisá que estás en eso. Te compromete.',
];
// Ejemplos para probar Hey Orga.
export const EXAMPLES = [
  'Mañana tengo que entregar el ensayo de ética, también llamar al dentista y el sábado comprarle algo a mi hermana.',
  'El viernes presento el prototipo, pagar la tarjeta antes del 20 y Carla me pidió el reel de Torre Vista hoy.',
];

/* Onboarding */
// Las 4 pestañas de la intro: t = línea blanca, s = línea gris, en = frase en inglés, art = dibujo.
export const INTRO = [
  {
    t: 'Del caaaaos,',
    s: 'te ayudamos a organizar.',
    en: 'Organizing ain’t perfect. Start with us.',
    art: 'chaos',
  },
  { t: 'Conectamos', s: 'las apps que ya ocupás.', en: 'Everything you know, connected.', art: 'apps' },
  { t: 'Te ayudamos', s: 'a elegir qué va primero.', en: 'Tough decisions? We got ’em.', art: 'pick' },
  { t: 'Keep on track', s: 'todooo.', en: 'No dejes que tus obligaciones te ganen.', art: 'track' },
];
// Opciones de Crear perfil.
export const RUBROS = ['Marketing', 'Web', 'Diseño', 'Tech', 'Comunicaciones', 'Otro'];
export const USOS: [string, string][] = [
  ['trabajo', 'Trabajo'],
  ['u', 'La U'],
  ['vida', 'Vida'],
];
export const FUENTES = ['TikTok', 'Instagram', 'Un amigo', 'La U', 'Otro'];

/* Nuevo workspace */
// Opciones del cuestionario de Nuevo workspace.
export const NW_TYPES = ['La U', 'Trabajo', 'Proyecto', 'Personal'];
export const NW_COLORS = ['#EF7A35', '#D8F35B', '#FF6FCF', '#7FB8FF', '#FFE45C'];
export const NW_CH: Record<string, string[]> = {
  wa: ['Investigación UMH', 'Familia', 'Chat contigo', 'Grupo del trabajo'],
  slack: ['#contenido', '#clientes', 'DM Diego'],
  gcal: ['Clases', 'Reuniones'],
  notion: ['Investigación UMH', 'Pendientes Homi'],
};
export const NW_PEOPLE = ['Graciela', 'Caleb', 'Christopher', 'Carla', 'Diego', 'Mamá', 'Andrés'];
export const NW_KW: Record<string, string[]> = {
  'La U': ['parcial', 'entrega', 'profe', 'avance', 'tarea'],
  Trabajo: ['cliente', 'cotización', 'reunión', 'reel', 'factura'],
  Proyecto: ['prototipo', 'avance', 'presentación', 'deadline'],
  Personal: ['pagar', 'comprar', 'cumple', 'cita', 'gym'],
};
export const NW_TIME = ['Mañanas', 'Tardes', 'Noches', 'Fines de semana'];

