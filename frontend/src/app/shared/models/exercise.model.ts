/** Refleja ExerciseDto del backend, campo a campo. */
export interface Exercise {
  id: string;
  name: string;
  /** Músculo objetivo fino: "pectorals", "lats", "quads". */
  targetMuscle?: string;
  /** Grupo corporal grueso: "chest", "back", "upper legs". Es el que filtra la UI. */
  bodyPart?: string;
  equipment?: string;
  imageUrl?: string;
}

/**
 * La ficha de un ejercicio: cómo se hace y qué trabaja. Refleja
 * ExerciseDetailDto.
 *
 * Aparte de `Exercise` porque ese viaja en el catálogo entero —1324 de golpe—
 * y esta lleva las instrucciones, que son 515 caracteres de media.
 */
export interface ExerciseDetail {
  id: string;
  name: string;
  equipment?: string;
  imageUrl?: string;
  /** Zona principal, ya reducida a las de la silueta ("pecho", "espalda"). */
  primaryGroup?: string;
  /** Las que también participan. No incluye la principal. */
  secondaryGroups: string[];
  /** Las instrucciones partidas en pasos. */
  steps: string[];
}
