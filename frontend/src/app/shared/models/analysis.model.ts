/** Refleja PersonalRecordDto. */
export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  /** 1RM estimado con Epley: peso × (1 + reps/30). Es una estimación, no una medición. */
  estimated1rm: number;
  achievedOn: string;
}

/** Un punto de la curva de progresión de un ejercicio. */
export interface ExerciseHistoryPoint {
  date: string;
  estimated1rm: number;
  topWeightKg: number;
  volumeKg: number;
  sets: number;
}

export interface ExerciseHistory {
  exerciseId: string;
  exerciseName: string;
  record: PersonalRecord | null;
  points: ExerciseHistoryPoint[];
}

/**
 * Volumen por grupo muscular. `intensity` va de 0 a 1 respecto al grupo más
 * trabajado: es lo que colorea el mapa, porque en kilos absolutos la pierna
 * siempre ganaría.
 */
export interface MuscleVolume {
  muscle: string;
  volumeKg: number;
  sets: number;
  intensity: number;
}

export interface WeeklyVolume {
  /** Siempre lunes. */
  weekStart: string;
  volumeKg: number;
  sessions: number;
}

export interface Plateau {
  exerciseId: string;
  exerciseName: string;
  sessionsStuck: number;
  best1rm: number;
  current1rm: number;
  suggestion: string;
}
