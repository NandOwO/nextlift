import { ChangeDetectionStrategy, Component, Input, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { ExerciseService } from '../../../core/services/exercise.service';
import { ExerciseDetail } from '../../models/exercise.model';
import { SiluetaMusculos } from '../muscle-silhouette/muscle-silhouette';
import { nombreDeEquipo, nombreDeGrupo } from '../../vocabulario';

/**
 * Cómo se hace un ejercicio y qué músculos trabaja.
 *
 * Se abre tocando la imagen, que es donde la mano va sola cuando uno duda. El
 * momento en que esto hace falta es entre serie y serie, con el móvil en una
 * mano: de ahí que las instrucciones salgan en pasos numerados y no como un
 * párrafo, y que la silueta esté arriba, antes que el texto.
 *
 * Todo esto ya estaba en la base de datos desde el principio —las 1324 filas
 * traen instrucciones en castellano y músculos secundarios— y no había forma
 * de verlo: la entidad no mapeaba esas dos columnas.
 */
@Component({
  selector: 'app-exercise-sheet',
  standalone: true,
  imports: [CommonModule, SiluetaMusculos],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('fundido', [
      transition(':enter', [style({ opacity: 0 }), animate('180ms', style({ opacity: 1 }))]),
      transition(':leave', [animate('180ms', style({ opacity: 0 }))])
    ]),
    trigger('subir', [
      transition(':enter', [
        style({ transform: 'translateY(100%)' }),
        animate('320ms cubic-bezier(0.22, 1, 0.36, 1)', style({ transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('260ms cubic-bezier(0.4, 0, 0.2, 1)', style({ transform: 'translateY(100%)' }))
      ])
    ])
  ],
  template: `
    <div *ngIf="abierta()" class="fixed inset-0 z-[110] flex flex-col justify-end"
         role="dialog" aria-modal="true" [attr.aria-label]="ficha()?.name || 'Ejercicio'">

      <div @fundido class="absolute inset-0 bg-canvas/80 backdrop-blur-sm" (click)="cerrar()"></div>

      <div @subir class="relative z-10 flex max-h-[88vh] flex-col rounded-t-[32px] border-t
                         border-border-custom bg-surface"
           style="padding-bottom: env(safe-area-inset-bottom, 0px);">

        <!-- Cabecera fija: el nombre no se pierde al desplazar los pasos. -->
        <div class="flex items-start justify-between gap-3 px-6 pb-3 pt-5">
          <div class="min-w-0">
            <h2 class="m-0 font-display text-2xl leading-tight tracking-wide text-text-primary">
              {{ ficha()?.name || nombreProvisional }}
            </h2>
            <p *ngIf="ficha()?.equipment" class="m-0 mt-0.5 text-sm text-subtle">
              {{ equipo(ficha()!.equipment) }}
            </p>
          </div>
          <button type="button" (click)="cerrar()" aria-label="Cerrar"
                  class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full
                         border-0 bg-surface-alto text-muted transition-colors hover:text-text-primary">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
                 stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>

        <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-6">

          <p *ngIf="cargando()" class="m-0 py-10 text-center text-sm text-subtle">Un momento…</p>
          <p *ngIf="error()" class="m-0 py-10 text-center text-sm text-danger">{{ error() }}</p>

          <ng-container *ngIf="ficha() as f">
            <!-- La imagen sobre blanco: los gifs del catálogo vienen con fondo blanco. -->
            <div *ngIf="f.imageUrl"
                 class="mb-4 flex aspect-video w-full items-center justify-center overflow-hidden
                        rounded-2xl bg-white">
              <img [src]="f.imageUrl" [alt]="'Demostración de ' + f.name"
                   class="h-full w-full object-contain p-3 mix-blend-multiply" />
            </div>

            <!-- Qué trabaja -->
            <section class="mb-5">
              <h3 class="m-0 mb-2 font-display text-lg tracking-wide text-text-primary">Qué trabaja</h3>

              <div class="flex items-center gap-4 rounded-2xl border border-border-custom bg-canvas/40 p-3">
                <div class="w-28 shrink-0">
                  <app-silueta-musculos [principal]="f.primaryGroup || null"
                                        [secundarios]="f.secondaryGroups"
                                        [descripcion]="descripcionMusculos(f)"></app-silueta-musculos>
                </div>

                <div class="min-w-0 flex-1">
                  <p *ngIf="f.primaryGroup" class="m-0 flex items-center gap-2">
                    <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>
                    <span class="font-bold text-text-primary">{{ grupo(f.primaryGroup) }}</span>
                  </p>

                  <p *ngIf="f.secondaryGroups.length" class="m-0 mt-2 flex items-start gap-2">
                    <span class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-steel/60" aria-hidden="true"></span>
                    <span class="text-sm text-muted">
                      También: {{ secundariosEnTexto(f) }}
                    </span>
                  </p>

                  <p *ngIf="!f.primaryGroup && !f.secondaryGroups.length" class="m-0 text-sm text-subtle">
                    El catálogo no dice qué músculos trabaja este ejercicio.
                  </p>
                </div>
              </div>
            </section>

            <!-- Cómo se hace -->
            <section *ngIf="f.steps.length">
              <h3 class="m-0 mb-2 font-display text-lg tracking-wide text-text-primary">Cómo se hace</h3>
              <ol class="m-0 flex list-none flex-col gap-3 p-0">
                <li *ngFor="let paso of f.steps; let i = index" class="flex gap-3">
                  <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full
                               bg-accent/15 font-display text-sm text-accent">{{ i + 1 }}</span>
                  <span class="text-sm leading-relaxed text-muted">{{ paso }}</span>
                </li>
              </ol>
            </section>

            <p class="m-0 mt-5 text-2xs text-faint">
              Guía general, no un consejo personal. Si algo te duele, para.
            </p>
          </ng-container>
        </div>
      </div>
    </div>
  `
})
export class ExerciseSheet {

  private ejercicios = inject(ExerciseService);

  /** El nombre que ya se conoce, para no dejar la cabecera vacía mientras carga. */
  @Input() nombreProvisional = '';

  readonly abierta = signal(false);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly ficha = signal<ExerciseDetail | null>(null);

  abrir(exerciseId: string, nombre = ''): void {
    if (!exerciseId) return;
    this.nombreProvisional = nombre;
    this.abierta.set(true);
    this.error.set('');

    // Si ya está la de este ejercicio, no se vuelve a pedir ni a parpadear.
    if (this.ficha()?.id === exerciseId) return;

    this.ficha.set(null);
    this.cargando.set(true);
    this.ejercicios.getExerciseDetail(exerciseId).subscribe({
      next: f => { this.ficha.set(f); this.cargando.set(false); },
      error: () => {
        this.cargando.set(false);
        this.error.set('No hemos podido cargar la ficha de este ejercicio.');
      }
    });
  }

  cerrar(): void {
    this.abierta.set(false);
  }

  grupo = nombreDeGrupo;
  equipo = nombreDeEquipo;

  secundariosEnTexto(f: ExerciseDetail): string {
    return f.secondaryGroups.map(nombreDeGrupo).join(', ');
  }

  descripcionMusculos(f: ExerciseDetail): string {
    const principal = f.primaryGroup ? nombreDeGrupo(f.primaryGroup) : '';
    const resto = this.secundariosEnTexto(f);
    if (principal && resto) return `Trabaja sobre todo ${principal}, y también ${resto}`;
    if (principal) return `Trabaja ${principal}`;
    return 'Músculos que trabaja este ejercicio';
  }
}
