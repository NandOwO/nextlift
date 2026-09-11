import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

/**
 * Confirmación tras crear la cuenta.
 *
 * Antes, al registrarse se saltaba directo al onboarding sin ninguna señal de
 * que la cuenta se hubiera creado. Esta pantalla confirma qué ha pasado y qué
 * viene después, y da el paso siguiente de forma explícita.
 */
@Component({
  selector: 'app-thanks',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas flex flex-col items-center justify-center px-6"
         style="padding-top: calc(2rem + env(safe-area-inset-top, 0px));
                padding-bottom: calc(2rem + env(safe-area-inset-bottom, 0px));">

      <div class="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] max-w-full bg-accent/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div class="relative z-10 flex flex-col items-center max-w-md w-full text-center">

        <div class="w-20 h-20 rounded-full bg-accent/15 border border-accent/30 flex items-center justify-center mb-8"
             aria-hidden="true">
          <svg class="w-10 h-10 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 class="text-3xl sm:text-4xl font-black text-text-primary tracking-tight m-0 mb-4"
            style="text-wrap: balance;">
          {{ nombre ? '¡Bienvenido, ' + nombre + '!' : '¡Bienvenido a NexLift!' }}
        </h1>

        <p class="text-muted leading-relaxed m-0 mb-2">
          Tu cuenta ya está creada.
        </p>
        <p class="text-muted leading-relaxed m-0 mb-10">
          Ahora vienen unas preguntas rápidas sobre cómo entrenas. Con eso te
          generamos una primera rutina; luego podrás cambiarla entera.
        </p>

        <a
          routerLink="/onboarding"
          class="btn-primary w-full py-4 no-underline"
        >
          Empezar
        </a>

        <a routerLink="/dashboard"
           class="mt-6 text-sm text-subtle hover:text-accent transition-colors">
          Prefiero hacerlo luego
        </a>
      </div>
    </div>
  `
})
export class Thanks {
  nombre = inject(AuthService).getCurrentUserValue()?.name?.split(' ')[0] ?? '';
}
