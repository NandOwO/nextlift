import { Exercise } from './exercise.model';

/**
 * Refleja ExerciseSuggestionDto.
 *
 * El `reason` no es decorativo: una lista de ejercicios propuestos sin decir por
 * que no se distingue de una lista aleatoria, y nadie acepta lo que no entiende.
 */
export interface ExerciseSuggestion {
  exercise: Exercise;
  reason: string;
  /** 'patron' | 'hueco' | 'alternativa' */
  kind: string;
  /** Solo en las alternativas: el ejercicio del dia al que sustituye. */
  replacesExerciseId?: string | null;
  replacesName?: string | null;
  targetSets: number;
  targetReps: string;
  restSeconds: number;
}
