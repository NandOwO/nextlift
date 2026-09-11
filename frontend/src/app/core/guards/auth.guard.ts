import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Exige sesión iniciada.
 *
 * Sin esto, entrar a /dashboard sin token montaba la pantalla, lanzaba las
 * peticiones, recibía 401 y solo entonces redirigía: el usuario veía un
 * parpadeo de interfaz vacía y se gastaban llamadas de red para nada.
 *
 * Es comodidad de la interfaz, no seguridad: quien manda es el backend, que
 * rechaza cualquier petición sin token válido.
 */
export const authGuard: CanActivateFn = (_ruta, estado) => {
  const router = inject(Router);

  if (inject(AuthService).getToken()) {
    return true;
  }

  // Se recuerda a dónde iba para volver ahí después de iniciar sesión.
  return router.createUrlTree(['/login'], {
    queryParams: { redirigir: estado.url }
  });
};

/**
 * Lo contrario: impide volver al login o al registro con la sesión ya abierta.
 */
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService).getToken() ? router.createUrlTree(['/dashboard']) : true;
};
