import { Exercise } from './exercise.model';

/** Refleja RoutineExerciseDto. */
export interface RoutineExercise {
  id?: string;
  exercise: Exercise;
  exerciseOrder: number;
  targetSets: number;
  /** Formato "8" o "8-12". */
  targetReps: string;
  restSeconds?: number;
  /** Los ejercicios con el mismo valor forman una superserie. */
  supersetGroupId?: string | null;
}

/** Refleja RoutineDayDto. */
export interface RoutineDay {
  id?: string;
  name: string;
  dayOrder: number;
  exercises: RoutineExercise[];
}

/** Refleja RoutineDto. */
export interface Routine {
  id?: string;
  name?: string;
  title: string;
  description?: string;
  /** Solo de lectura: lo genera el servidor al compartir. */
  shareToken?: string;
  shareDescription?: string;
  isActive: boolean;
  days: RoutineDay[];
}
