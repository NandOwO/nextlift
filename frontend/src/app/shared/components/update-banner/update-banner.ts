import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UpdateService } from '../../../core/services/update.service';

/**
 * Barra discreta cuando hay una versión nueva descargada.
 *
 * Va sobre la barra inferior y no tapa nada importante. No se impone: quien
 * pulsa es la persona, porque recargar en mitad de una serie perdería lo que
 * esté escrito. Durante un entrenamiento ni siquiera aparece.
 */
@Component({
  selector: 'app-update-banner',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngIf="actualizacion.hayVersionNueva() && !actualizacion.entrenando()"
         class="barra fixed inset-x-0 z-40 flex justify-center px-4"
         style="bottom: calc(var(--nav-space, 0px) + 0.75rem);"
         role="status">
      <div class="flex w-full max-w-sm items-center gap-3 rounded-2xl border border-accent/30
                  bg-surface/95 px-4 py-3 shadow-2xl backdrop-blur-md">
        <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent"
              aria-hidden="true">
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
               stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>
          </svg>
        </span>
        <p class="m-0 min-w-0 flex-1 text-sm text-text-primary">
          Hay una versión nueva de NexLift.
        </p>
        <button type="button" (click)="actualizacion.actualizar()"
                [disabled]="actualizacion.actualizando()"
                class="shrink-0 cursor-pointer rounded-xl border-0 bg-accent px-3.5 py-2 text-sm
                       font-bold text-canvas transition-opacity hover:opacity-90 disabled:opacity-60">
          {{ actualizacion.actualizando() ? 'Un momento…' : 'Actualizar' }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .barra { animation: subir 400ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
    @keyframes subir { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .barra { animation: none; } }
  `]
})
export class UpdateBanner {
  actualizacion = inject(UpdateService);
}
