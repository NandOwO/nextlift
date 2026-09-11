import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import { ConfirmationService, MessageService } from 'primeng/api';
import Aura from '@primeuix/themes/aura';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }), 
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAnimationsAsync(),
    // Chart.js NO se registra aquí: solo lo usan el panel y la pantalla de
    // progreso, así que se provee en esas dos rutas y viaja en su propio
    // fragmento en vez de en el paquete inicial.
    // Avisos y confirmaciones de la app (ver NotificationService).
    MessageService,
    ConfirmationService,
    providePrimeNG({
        theme: {
            preset: Aura
        }
    })
  ]
};
