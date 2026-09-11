import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LogSetRequest, SetLog, WorkoutSession } from '../../shared/models/workout.model';

@Injectable({
  providedIn: 'root'
})
export class WorkoutService {
  private apiUrl = `${environment.apiUrl}/workouts`;

  constructor(private http: HttpClient) {}

  startSession(routineDayId: string): Observable<WorkoutSession> {
    return this.http.post<WorkoutSession>(`${this.apiUrl}/start/${routineDayId}`, {});
  }

  getActiveSession(): Observable<WorkoutSession> {
    return this.http.get<WorkoutSession>(`${this.apiUrl}/active`);
  }

  logSet(sessionId: string, logData: LogSetRequest): Observable<SetLog> {
    return this.http.post<SetLog>(`${this.apiUrl}/${sessionId}/log`, logData);
  }

  finishSession(sessionId: string): Observable<WorkoutSession> {
    return this.http.post<WorkoutSession>(`${this.apiUrl}/${sessionId}/finish`, {});
  }

  /**
   * Sustituye un ejercicio solo en esta sesión. La rutina no se modifica:
   * la respuesta trae la lista de sustituciones aplicadas.
   */
  swapExercise(sessionId: string, oldExerciseId: string, newExerciseId: string): Observable<WorkoutSession> {
    const params = new HttpParams().set('newExerciseId', newExerciseId);
    return this.http.put<WorkoutSession>(
      `${this.apiUrl}/${sessionId}/swap-exercise/${oldExerciseId}`, {}, { params });
  }

  /** Última serie registrada por ejercicio, indexada por exerciseId. */
  getRecentSets(routineDayId: string): Observable<Record<string, SetLog>> {
    return this.http.get<Record<string, SetLog>>(`${this.apiUrl}/recent-sets/${routineDayId}`);
  }

  getUserSessions(page = 0, size = 50): Observable<WorkoutSession[]> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<WorkoutSession[]>(`${this.apiUrl}/history`, { params });
  }
}
