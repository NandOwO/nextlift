import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';
import { ConfirmationService, MessageService } from 'primeng/api';

/**
 * Los providers que necesita cualquier componente de la app para montarse.
 *
 * Existe porque los seis `.spec.ts` del proyecto eran los que genera
 * `ng generate`: montaban el componente sin providers y fallaban con NG0201 en
 * cuanto el componente inyectaba algo. Nadie se dio cuenta porque el target de
 * test de angular.json no llegaba a validar (pasaba `polyfills`, que el
 * builder `@angular/build:unit-test` no acepta), asi que `ng test` moria antes
 * de ejecutar nada y la suite entera llevaba todo el proyecto sin correr.
 *
 * Al repetir estos providers en cada spec se olvidaba uno cada vez, asi que
 * estan aqui: un spec pide esto y anade lo suyo.
 *
 * Notas de lo que se sustituye respecto a `appConfig`:
 *  - `provideHttpClientTesting` en lugar del interceptor real: un test no debe
 *    salir a la red ni depender de que el backend este levantado.
 *  - `provideNoopAnimations`, para que las animaciones no obliguen a esperar
 *    temporizadores en cada asercion.
 *  - nada de service worker: en test no hay ninguno que registrar.
 *  - no se toca la deteccion de cambios: la app va con zonas y el TestBed ya
 *    la inicializa, asi que forzar un modo aqui solo la desalinearia del que
 *    corre en produccion.
 */
export function providersDeLaApp() {
  return [
    provideRouter([]),
    provideHttpClient(),
    provideHttpClientTesting(),
    provideNoopAnimations(),
    MessageService,
    ConfirmationService,
    providePrimeNG({ theme: { options: { darkModeSelector: '.dark' } } }),
  ];
}
