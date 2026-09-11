import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ExerciseHistory, MuscleVolume, PersonalRecord, Plateau, WeeklyVolume
} from '../../shared/models/analysis.model';

/**
 * Lecturas derivadas del histórico de series.
 *
 * Todo se calcula en el servidor sobre `set_logs`, sin tablas de resumen que
 * mantener. Son consultas de solo lectura y baratas.
 */
@Injectable({ providedIn: 'root' })
export class AnalysisService {

  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/analysis`;

  /** Mejor marca de cada ejercicio, de la más reciente a la más antigua. */
  getRecords(): Observable<PersonalRecord[]> {
    return this.http.get<PersonalRecord[]>(`${this.apiUrl}/records`);
  }

  /** Curva de progresión de un ejercicio concreto. */
  getExerciseHistory(exerciseId: string): Observable<ExerciseHistory> {
    return this.http.get<ExerciseHistory>(`${this.apiUrl}/exercise/${exerciseId}`);
  }

  getWeeklyVolume(weeks = 12): Observable<WeeklyVolume[]> {
    return this.http.get<WeeklyVolume[]>(`${this.apiUrl}/weekly-volume`,
      { params: new HttpParams().set('weeks', weeks) });
  }

  /** Volumen por grupo muscular para el mapa de calor. */
  getMuscleVolume(days = 28): Observable<MuscleVolume[]> {
    return this.http.get<MuscleVolume[]>(`${this.apiUrl}/muscle-volume`,
      { params: new HttpParams().set('days', days) });
  }

  /** Ejercicios en los que se llevan varias sesiones sin progresar. */
  getPlateaus(): Observable<Plateau[]> {
    return this.http.get<Plateau[]>(`${this.apiUrl}/plateaus`);
  }
}
