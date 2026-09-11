import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, tap, throwError } from 'rxjs';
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

/**
 * Rutas de sesión: no llevan token de acceso y un 401 suyo es definitivo.
 *
 * El filtro JWT del servidor responde 401 en cuanto ve un Bearer caducado,
 * antes de mirar si la ruta es pública. Si /auth/refresh llevara el token
 * viejo, la renovación fallaría siempre por el propio token que viene a
 * renovar.
 */
const RUTAS_DE_SESION = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

const esRutaDeSesion = (url: string) => RUTAS_DE_SESION.some(r => url.includes(r));

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const conexion = inject(ConnectivityService);

  const conToken = (r: typeof req) => {
    const token = authService.getToken();
    return token && !esRutaDeSesion(r.url)
      ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : r;
  };

  const salir = () => {
    authService.logout();
    router.navigate(['/login']);
  };

  return next(conToken(req)).pipe(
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
      if (error.status !== 401) {
        return throwError(() => error);
      }

      // Un 401 del propio login, registro o refresco no tiene arreglo.
      if (esRutaDeSesion(req.url)) {
        if (req.url.includes('/auth/refresh')) salir();
        return throwError(() => error);
      }

      // El token de acceso ha caducado (dura una hora). Se renueva con el de
      // refresco y se repite la petición con el nuevo; la persona no ve nada.
      // Si la renovación también falla, entonces sí: fuera.
      //
      // El catchError va ANTES del switchMap a propósito: así solo recoge los
      // fallos de la renovación. Los errores del reintento (un 404 de "no hay
      // sesión abierta", por ejemplo) tienen que llegar a quien hizo la
      // petición, que sabe qué significan. Con el orden al revés, ese 404
      // cerraba la sesión nada más renovarla.
      return authService.refrescar().pipe(
        catchError(fallo => {
          salir();
          return throwError(() => fallo);
        }),
        switchMap(() => next(conToken(req)))
      );
    })
  );
};
