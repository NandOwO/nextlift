/**
 * Cómo se llaman en castellano las cosas que el catálogo guarda en inglés.
 *
 * El backend reduce cuarenta músculos a quince grupos y los devuelve con
 * clave interna ("cuadriceps", "gluteos"): sin tildes y en minúscula, porque
 * son identificadores, no texto. El equipo llega tal cual del catálogo
 * original ("body weight", "ez barbell"). Las dos traducciones viven aquí y
 * no dentro de un componente, porque las usan el mapa de calor y la ficha del
 * ejercicio, y dos copias de un diccionario acaban divergiendo.
 */

const GRUPOS: Record<string, string> = {
  cuadriceps: 'Cuádriceps',
  triceps: 'Tríceps',
  biceps: 'Bíceps',
  gluteos: 'Glúteos',
  isquios: 'Isquios',
  gemelos: 'Gemelos',
  abdomen: 'Abdomen',
  espalda: 'Espalda',
  pecho: 'Pecho',
  hombros: 'Hombros',
  trapecio: 'Trapecio',
  antebrazos: 'Antebrazos',
  aductores: 'Aductores',
  abductores: 'Abductores',
  cuello: 'Cuello'
};

/** Un grupo muscular, con su nombre de persona. */
export function nombreDeGrupo(grupo: string | null | undefined): string {
  if (!grupo) return '';
  return GRUPOS[grupo] ?? grupo.charAt(0).toUpperCase() + grupo.slice(1);
}

/**
 * Los 28 valores de `equipment` del catálogo.
 *
 * Alguno es más máquina concreta que categoría ("skierg machine"), pero son
 * los que hay y traducirlos es mejor que enseñar "body weight" en una app en
 * castellano.
 */
const EQUIPO: Record<string, string> = {
  'assisted': 'Asistido',
  'band': 'Banda elástica',
  'barbell': 'Barra',
  'body weight': 'Peso corporal',
  'bosu ball': 'Bosu',
  'cable': 'Polea',
  'dumbbell': 'Mancuernas',
  'elliptical machine': 'Elíptica',
  'ez barbell': 'Barra Z',
  'hammer': 'Martillo',
  'kettlebell': 'Pesa rusa',
  'leverage machine': 'Máquina de palanca',
  'medicine ball': 'Balón medicinal',
  'olympic barbell': 'Barra olímpica',
  'resistance band': 'Banda de resistencia',
  'roller': 'Rodillo',
  'rope': 'Cuerda',
  'skierg machine': 'Máquina de esquí',
  'sled machine': 'Trineo',
  'smith machine': 'Multipower',
  'stability ball': 'Fitball',
  'stationary bike': 'Bicicleta estática',
  'stepmill machine': 'Escaladora',
  'tire': 'Neumático',
  'trap bar': 'Barra hexagonal',
  'upper body ergometer': 'Ergómetro de brazos',
  'weighted': 'Con lastre',
  'wheel roller': 'Rueda abdominal'
};

/** El equipo que hace falta, en castellano. */
export function nombreDeEquipo(equipo: string | null | undefined): string {
  if (!equipo) return '';
  const clave = equipo.trim().toLowerCase();
  return EQUIPO[clave] ?? equipo.charAt(0).toUpperCase() + equipo.slice(1);
}
