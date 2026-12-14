/* =========================================================
   ORGAAA · LANDING · TEXTOS
   Todo el texto de la landing está acá para poder cambiarlo sin tocar el diseño.
   ========================================================= */

// Escena del hero: mensajes desordenados (raw) que se convierten en tareas (orden).
// cx/cy/rot: dónde arrancan en el caos (en % de la escena). rank: lugar en la lista ordenada.
export const CAOS = [
  { raw: 'Audio · 0:42 “lo del informe…”', tipo: 'audio', orden: 'Mandar el informe', meta: 'Hoy · 5 pm', color: '#ef7a35', cx: 10, cy: 4, rot: -9, rank: 0 },
  { raw: '“mañana parcial de cálculo!!”', tipo: 'texto', orden: 'Estudiar para Cálculo', meta: 'Hoy · 7 pm', color: '#7fb8ff', cx: -2, cy: 26, rot: 6, rank: 1 },
  { raw: 'Foto · pizarra.jpg', tipo: 'foto', orden: 'Repasar capítulo 4', meta: 'Mié', color: '#ffe45c', cx: 14, cy: 46, rot: -4, rank: 3 },
  { raw: '“pagá la luz antes del 20”', tipo: 'texto', orden: 'Pagar la luz', meta: 'Antes del 20', color: '#d8f35b', cx: 2, cy: 64, rot: 8, rank: 4 },
  { raw: '“reu con Diego el jueves 10”', tipo: 'texto', orden: 'Reunión con Diego', meta: 'Jue · 10 am', color: '#ff6fcf', cx: 9, cy: 81, rot: -7, rank: 2 },
] as const;

export const PASOS = [
  {
    n: '1',
    t: 'Le escribís a Orga por WhatsApp.',
    p: 'Como le escribirías a un amigo: un texto rápido, un audio de camino o la foto de la pizarra.',
  },
  { n: '2', t: 'Orga lo entiende.', p: 'Saca qué hay que hacer, para cuándo y a qué parte de tu vida va.' },
  { n: '3', t: 'Aparece ordenado en tu app.', p: 'Abrís Orga y tu día ya está armado, con lo primero arriba.' },
] as const;

export const INTELIGENTE = [
  { k: 'audio', t: 'Transcribe tus audios', p: 'Hablale de camino. Orga lo pasa a texto y se queda con lo importante.' },
  { k: 'foto', t: 'Lee tus fotos', p: 'La pizarra, el recibo, la captura del grupo: Orga la lee por vos.' },
  { k: 'prioridad', t: 'Prioriza', p: 'Lo urgente arriba. Lo que puede esperar, después. Sin que vos lo acomodes.' },
  { k: 'fecha', t: 'Pone fechas solo', p: '“El jueves”, “antes del 20”, “mañana a las 3”: lo entiende y lo agenda.' },
] as const;

// Barras de "Aprende de tu ritmo" (cuánto rendís en cada franja del día, 0 a 1).
export const RITMO = [
  { h: '7', v: 0.35 },
  { h: '9', v: 0.95 },
  { h: '11', v: 0.75 },
  { h: '1', v: 0.3 },
  { h: '3', v: 0.5 },
  { h: '5', v: 0.65 },
  { h: '7', v: 0.4 },
  { h: '9', v: 0.2 },
] as const;

// Planes: todavía sin precio. Los puntos de Pro son una propuesta: revisarlos antes de publicar en grande.
export const PLANES = [
  {
    k: 'gratis',
    nombre: 'Gratis',
    precio: '$0',
    nota: 'Para empezar a ordenarte.',
    puntos: ['Escribile a Orga por WhatsApp: texto, audio y fotos', 'Tu día ordenado en la app', 'Fechas y prioridades automáticas'],
  },
  {
    k: 'pro',
    nombre: 'Pro',
    precio: 'Precio por definir',
    nota: 'Para quienes le meten a todo.',
    puntos: ['Todo lo de Gratis', 'Más audios y fotos por día', 'Widgets e isla dinámica', 'Novedades antes que nadie'],
  },
] as const;

export const PERFILES = [
  { k: 'estudia', t: 'Estudio' },
  { k: 'trabaja', t: 'Trabajo' },
  { k: 'ambos', t: 'Las dos' },
] as const;
