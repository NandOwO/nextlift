import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, shareReplay } from 'rxjs';
import { Exercise, ExerciseDetail } from '../../shared/models/exercise.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ExerciseService {
  private apiUrl = `${environment.apiUrl}/exercises`;

  /**
   * El catálogo completo son ~1.300 ejercicios que no cambian durante la sesión.
   * Se pide una sola vez y se reparte entre todos los suscriptores; el backend
   * además responde con ETag, así que un recargado de página suele acabar en 304.
   */
  private catalogo$?: Observable<Exercise[]>;

  constructor(private http: HttpClient) {}

  getAllExercises(search?: string): Observable<Exercise[]> {
    if (search) {
      // La búsqueda libre siempre va al servidor: el resultado depende del texto.
      const params = new HttpParams().set('search', search);
      return this.http.get<Exercise[]>(this.apiUrl, { params });
    }

    if (!this.catalogo$) {
      this.catalogo$ = this.http
        .get<Exercise[]>(this.apiUrl)
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.catalogo$;
  }

  /**
   * La ficha de un ejercicio. Se cachea por id mientras dure la sesión: el
   * catálogo no cambia, y durante un entrenamiento es normal abrir y cerrar
   * la misma ficha varias veces entre series.
   */
  private fichas = new Map<string, Observable<ExerciseDetail>>();

  getExerciseDetail(id: string): Observable<ExerciseDetail> {
    let ficha = this.fichas.get(id);
    if (!ficha) {
      ficha = this.http.get<ExerciseDetail>(`${this.apiUrl}/${id}`)
        .pipe(shareReplay({ bufferSize: 1, refCount: false }));
      this.fichas.set(id, ficha);
    }
    return ficha;
  }
}
