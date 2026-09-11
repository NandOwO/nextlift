import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ConnectivityService } from '../services/connectivity.service';

/**
 * Mensaje legible de un error de la API.
 *
 * El backend responde con ProblemDetail (RFC 7807): `detail` lleva la
 * explicación y, en errores de validación, `errors` trae el detalle campo a
 * campo. Antes todo llegaba como 400 con un texto suelto y el frontend no podía
 * distinguir "no existe" de "no es tuyo" de "faltan datos".
 */
export function mensajeDeError(error: unknown, porDefecto = 'Algo ha salido mal. Inténtalo de nuevo.'): string {
  if (!(error instanceof HttpErrorResponse)) {
    return porDefecto;
  }

  if (error.status === 0) {
    return 'No hay conexión con el servidor. Comprueba tu red.';
  }

  const cuerpo = error.error;

  if (cuerpo?.errors && typeof cuerpo.errors === 'object') {
    const primero = Object.values(cuerpo.errors)[0];
    if (typeof primero === 'string') {
      return primero;
    }
  }

  if (typeof cuerpo?.detail === 'string') {
    return cuerpo.detail;
  }
  if (typeof cuerpo?.message === 'string') {
    return cuerpo.message;
  }

  return porDefecto;
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const conexion = inject(ConnectivityService);
  const token = authService.getToken();

  const peticion = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(peticion).pipe(
    // Cualquier respuesta del servidor, aunque sea un error, demuestra que hay
    // conexión. Es la señal más fiable que tenemos.
    tap({ next: () => conexion.marcarConConexion() }),
    catchError((error: HttpErrorResponse) => {
      // Estado 0 significa que no hubo respuesta: red caída, servidor apagado o
      // wifi captiva. `navigator.onLine` no lo detecta — dice que hay interfaz
      // levantada, que es justo lo que pasa en el sótano de un gimnasio.
      if (ConnectivityService.esFalloDeRed(error)) {
        conexion.marcarSinConexion();
      }

      // Solo el 401 significa "tu sesión ya no vale". El 403 significa "esto no
      // es tuyo", que es un error de la pantalla, no de la sesión: cerrar sesión
      // ahí expulsaba al usuario por pulsar donde no debía.
      if (error.status === 401) {
        authService.logout();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};
