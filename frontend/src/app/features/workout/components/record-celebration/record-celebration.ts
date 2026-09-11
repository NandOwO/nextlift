import { ChangeDetectionStrategy, Component, Input, OnChanges, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { animate, style, transition, trigger } from '@angular/animations';

/**
 * El momento del récord.
 *
 * Es la única celebración de la app y por eso puede permitirse ser generosa: si
 * cada acción celebrara, ninguna significaría nada. Aparece justo al registrar
 * la serie que bate la marca, no en el resumen final — un récord contado al
 * terminar ya no es una noticia, es una estadística.
 *
 * No bloquea: se desvanece sola a los 4 segundos y el usuario puede seguir
 * marcando series por debajo.
 */
@Component({
  selector: 'app-record-celebration',
  standalone: true,
  imports: [CommonModule],
  animations: [
    trigger('entrar', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-14px) scale(0.94)' }),
        // Rebote corto: el sobreimpulso es lo que da la sensación de "¡toma!".
        animate('420ms cubic-bezier(0.16, 1.2, 0.3, 1)',
                style({ opacity: 1, transform: 'translateY(0) scale(1)' }))
      ]),
      transition(':leave', [
        animate('260ms ease-in', style({ opacity: 0, transform: 'translateY(-10px)' }))
      ])
    ])
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngIf="visible()"
         @entrar
         role="status"
         aria-live="polite"
         class="fixed left-4 right-4 z-[220] mx-auto max-w-sm"
         style="top: calc(1rem + env(safe-area-inset-top, 0px));">

      <div class="relative overflow-hidden rounded-2xl border border-accent/40
                  bg-surface px-5 py-4 shadow-accent-lg">

        <!-- Barrido de luz: cruza una vez y se va. -->
        <div class="destello absolute inset-0 pointer-events-none" aria-hidden="true"></div>

        <div class="relative flex items-center gap-4">
          <div class="trofeo shrink-0 flex h-12 w-12 items-center justify-center
                      rounded-full bg-accent/15 text-accent">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
              <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
              <path d="M4 22h16"/>
              <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
              <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
              <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
            </svg>
          </div>

          <div class="min-w-0">
            <p class="m-0 text-2xs font-bold uppercase tracking-[0.16em] text-accent">
              Récord personal
            </p>
            <p class="m-0 mt-0.5 text-xl font-black text-text-primary">
              {{ pesoKg }} kg × {{ reps }}
            </p>
            <p class="m-0 text-sm text-subtle truncate">{{ ejercicio }}</p>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .destello {
      background: linear-gradient(
        100deg,
        transparent 30%,
        rgb(var(--accent) / 0.18) 50%,
        transparent 70%
      );
      transform: translateX(-100%);
      animation: barrido 900ms 180ms ease-out;
    }
    @keyframes barrido { to { transform: translateX(100%); } }

    .trofeo { animation: latido 620ms 120ms cubic-bezier(0.34, 1.56, 0.64, 1); }
    @keyframes latido {
      0%   { transform: scale(0.7) rotate(-8deg); }
      55%  { transform: scale(1.12) rotate(3deg); }
      100% { transform: scale(1) rotate(0); }
    }

    /* Quien pide menos movimiento recibe el aviso igual, sin coreografía. */
    @media (prefers-reduced-motion: reduce) {
      .destello, .trofeo { animation: none; }
      .destello { display: none; }
    }
  `]
})
export class RecordCelebration implements OnChanges {

  /** Cambia de valor cada vez que hay un récord nuevo; eso dispara la aparición. */
  @Input() disparador = 0;
  @Input() pesoKg = 0;
  @Input() reps = 0;
  @Input() ejercicio = '';

  visible = signal(false);
  private temporizador?: ReturnType<typeof setTimeout>;

  ngOnChanges(): void {
    if (!this.disparador) {
      return;
    }

    clearTimeout(this.temporizador);
    this.visible.set(true);

    // Vibración corta. En el móvil, dentro del gimnasio y con ruido, es lo
    // único que el usuario nota de verdad. Al empaquetar con Capacitor esto
    // pasa a @capacitor/haptics, que llega también a iOS.
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([18, 40, 28]);
    }

    this.temporizador = setTimeout(() => this.visible.set(false), 4000);
  }
}
