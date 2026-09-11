import { Exercise } from './exercise.model';
import { RoutineDay } from './routine.model';

/** Refleja SetLogDto. */
export interface SetLog {
  id?: string;
  /** Generado en el móvil antes de enviar; evita duplicados al reenviar sin conexión. */
  clientId?: string;
  exerciseId: string;
  /** Solo de lectura, lo rellena el backend. */
  exerciseName?: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
  isWarmup: boolean;
  /** ISO-8601 con zona (el backend envía instantes, no fechas sin zona). */
  loggedAt?: string;
  /**
   * Solo de lectura: la serie acaba de batir la mejor marca del ejercicio.
   * Llega en la respuesta de registrar, para poder celebrarlo en el momento.
   */
  personalRecord?: boolean;
}

/** Cuerpo de POST /workouts/{id}/log. */
export interface LogSetRequest {
  exerciseId: string;
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe?: number;
  isWarmup: boolean;
}

/**
 * Ejercicio sustituido durante una sesión. La rutina no cambia: el cliente
 * aplica la sustitución sobre routineDay.exercises al montar la pantalla.
 */
export interface ExerciseSwap {
  originalExerciseId: string;
  replacement: Exercise;
}

/** Refleja WorkoutSessionDto. */
export interface WorkoutSession {
  id: string;
  routineDay: RoutineDay;
  /** ISO-8601 con zona. */
  startTime: string;
  endTime?: string;
  isCompleted: boolean;
  setLogs?: SetLog[];
  exerciseSwaps?: ExerciseSwap[];
}

/** Refleja CalendarDayDto. */
export interface CalendarDay {
  date: string;
  name: string;
  tag: 'push' | 'pull' | 'legs' | 'other';
  durationMinutes: number;
  totalVolumeKg: number;
}

/** Refleja CalendarSummaryDto. */
export interface CalendarSummary {
  currentStreak: number;
  daysTrainedThisMonth: number;
  days: CalendarDay[];
}
