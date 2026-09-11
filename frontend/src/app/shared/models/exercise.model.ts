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
