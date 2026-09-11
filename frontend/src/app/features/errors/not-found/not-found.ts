import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

/**
 * Pantalla 404.
 *
 * Antes no existía ninguna ruta comodín: una URL mal escrita dejaba la pantalla
 * en blanco, sin explicación y sin forma de volver.
 */
@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas flex flex-col items-center justify-center px-6 text-center"
         style="padding-top: calc(2rem + env(safe-area-inset-top, 0px));">

      <div class="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] max-w-full bg-accent/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div class="relative z-10 flex flex-col items-center max-w-md">
        <p class="font-black text-accent tracking-[0.3em] text-sm uppercase m-0 mb-4">Error 404</p>

        <h1 class="text-4xl sm:text-5xl font-black text-text-primary tracking-tight m-0 mb-4"
            style="text-wrap: balance;">
          Esta página no existe
        </h1>

        <p class="text-muted text-base leading-relaxed m-0 mb-10">
          Puede que el enlace esté mal escrito, o que la página haya cambiado de
          sitio. No has hecho nada mal.
        </p>

        <div class="flex flex-col w-full gap-3">
          <a
            [routerLink]="destinoPrincipal"
            class="btn-primary w-full py-4 no-underline"
          >
            {{ haySesion ? 'Ir a mi entrenamiento' : 'Ir al inicio' }}
          </a>

          <button
            type="button"
            (click)="volver()"
            class="btn-secondary w-full py-4"
          >
            Volver atrás
          </button>
        </div>

        <a routerLink="/contacto"
           class="mt-8 text-sm text-subtle hover:text-accent transition-colors">
          ¿Creías que aquí había algo? Escríbenos
        </a>
      </div>
    </div>
  `
})
export class NotFound {
  private location = inject(Location);

  haySesion = !!inject(AuthService).getToken();

  /** Con sesión iniciada, el sitio útil es el panel; sin ella, la portada. */
  destinoPrincipal = this.haySesion ? '/dashboard' : '/';

  volver(): void {
    // Si se ha llegado por enlace directo no hay historial al que volver.
    if (window.history.length > 1) {
      this.location.back();
    }
  }
}
