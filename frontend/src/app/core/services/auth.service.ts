import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
  id: string;
  email: string;
  name?: string;
}

export interface AuthResponse {
  /** JWT de acceso: dura una hora. */
  token: string;
  /** Token de refresco: dura un mes y se rota en cada uso. */
  refreshToken: string;
  user: User;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  
  constructor(private http: HttpClient) {
    this.loadUserFromStorage();
  }

  get currentUser(): Observable<User | null> {
    return this.currentUserSubject.asObservable();
  }

  getCurrentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  /** La renovación en curso, si la hay. Ver `refrescar()`. */
  private renovacion$: Observable<AuthResponse> | null = null;

  /**
   * Cambia el token de refresco por un par nuevo.
   *
   * Si varias peticiones reciben 401 a la vez (al abrir Inicio salen cuatro
   * o cinco), solo se hace UNA llamada a /refresh y todas esperan a la misma.
   * Sin esto, cada una rotaría el token por su cuenta: la primera ganaría y
   * las demás presentarían un token ya usado, que el servidor interpreta como
   * robo y cierra todas las sesiones. La app se expulsaría a sí misma.
   */
  refrescar(): Observable<AuthResponse> {
    if (this.renovacion$) return this.renovacion$;

    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      return new Observable(sub => sub.error(new Error('Sin token de refresco')));
    }

    this.renovacion$ = this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/refresh`, { refreshToken })
      .pipe(
        tap(respuesta => this.handleAuthResponse(respuesta)),
        finalize(() => { this.renovacion$ = null; }),
        shareReplay(1)
      );
    return this.renovacion$;
  }

  login(credentials: any): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, credentials).pipe(
      tap(response => this.handleAuthResponse(response))
    );
  }

  register(userData: any): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, userData).pipe(
      tap(response => this.handleAuthResponse(response))
    );
  }

  /**
   * Cierra la sesión. Se avisa al servidor para que revoque el token de
   * refresco; si no hay red, da igual: lo local se borra de todas formas y el
   * token caducará solo. Por eso no se espera a la respuesta.
   */
  logout(): void {
    const refreshToken = localStorage.getItem('refresh_token');
    if (refreshToken) {
      this.http.post(`${environment.apiUrl}/auth/logout`, { refreshToken })
        .subscribe({ error: () => {} });
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('current_user');
    this.currentUserSubject.next(null);
  }

  private handleAuthResponse(response: AuthResponse): void {
    localStorage.setItem('access_token', response.token);
    if (response.refreshToken) {
      localStorage.setItem('refresh_token', response.refreshToken);
    }
    localStorage.setItem('current_user', JSON.stringify(response.user));
    this.currentUserSubject.next(response.user);
  }

  private loadUserFromStorage(): void {
    const userStr = localStorage.getItem('current_user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        this.currentUserSubject.next(user);
      } catch (e) {
        console.error('Failed to parse user from local storage', e);
      }
    }
  }
}
