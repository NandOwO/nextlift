import { ApplicationConfig, isDevMode, provideZoneChangeDetection } from '@angular/core';
import { provideServiceWorker } from '@angular/service-worker';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import { ConfirmationService, MessageService } from 'primeng/api';
import { NexLiftPreset } from './core/primeng-theme';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }), 
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    // Sin esto, "Añadir a pantalla de inicio" daba una pestaña con icono que
    // sin red se quedaba en blanco. Solo en producción: en desarrollo cachearía
    // fragmentos que cambian con cada guardado y se vería código viejo.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
    // Avisos y confirmaciones de la app (ver NotificationService).
    MessageService,
    ConfirmationService,
    providePrimeNG({
        theme: {
            preset: NexLiftPreset,
            options: {
                // La app decide el esquema con la clase .dark en <html>, no
                // con la preferencia del sistema. Sin esto PrimeNG miraba
                // prefers-color-scheme y podía pintar un diálogo claro sobre
                // una app oscura.
                darkModeSelector: '.dark'
            }
        }
    })
  ]
};
