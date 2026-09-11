import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Routine } from '../../shared/models/routine.model';
import { ExerciseSuggestion } from '../../shared/models/suggestion.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RoutineService {
  private apiUrl = `${environment.apiUrl}/routines`;

  constructor(private http: HttpClient) {}

  getUserRoutines(): Observable<Routine[]> {
    return this.http.get<Routine[]>(this.apiUrl);
  }

  getRoutineById(id: string): Observable<Routine> {
    return this.http.get<Routine>(`${this.apiUrl}/${id}`);
  }

  createRoutine(routine: Routine): Observable<Routine> {
    return this.http.post<Routine>(this.apiUrl, routine);
  }

  /**
   * Actualiza una rutina existente. Antes no existía y el editor llamaba a
   * createRoutine también al editar, creando una rutina nueva en cada guardado.
   */
  updateRoutine(id: string, routine: Routine): Observable<Routine> {
    return this.http.put<Routine>(`${this.apiUrl}/${id}`, routine);
  }

  /**
   * Que le falta a un dia concreto. No modifica nada: quien decide si acepta
   * una sugerencia es la persona, desde el editor.
   */
  getSuggestions(routineId: string, dayId: string): Observable<ExerciseSuggestion[]> {
    return this.http.get<ExerciseSuggestion[]>(
      `${this.apiUrl}/${routineId}/days/${dayId}/suggestions`);
  }

  generateRoutine(): Observable<Routine> {
    return this.http.post<Routine>(`${this.apiUrl}/generate`, {});
  }

  generateExpressRoutine(zone: string, durationMinutes: number): Observable<{routineDayId: string}> {
    return this.http.post<{routineDayId: string}>(`${this.apiUrl}/express`, { zone, durationMinutes });
  }

  shareRoutine(id: string, description?: string): Observable<{shareToken: string}> {
    return this.http.post<{shareToken: string}>(`${this.apiUrl}/${id}/share`, { description });
  }

  unshareRoutine(id: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${id}/unshare`, {});
  }

  getSharedRoutine(token: string): Observable<Routine> {
    return this.http.get<Routine>(`${this.apiUrl}/shared/${token}`);
  }

  importRoutine(token: string): Observable<Routine> {
    return this.http.post<Routine>(`${this.apiUrl}/import/${token}`, {});
  }

  /**
   * Pasa una rutina guardada a ser la activa.
   *
   * Va por su propio endpoint y no como un campo de `updateRoutine`: el editor
   * manda `isActive: true` en cada guardado, así que si el PUT lo respetara,
   * corregir el nombre de una rutina archivada te la pondría como rutina del
   * día. El servidor desactiva las demás en la misma operación.
   */
  activarRutina(id: string): Observable<Routine> {
    return this.http.post<Routine>(`${this.apiUrl}/${id}/activate`, {});
  }

  deleteRoutine(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
