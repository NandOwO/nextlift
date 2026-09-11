import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { WorkoutService } from '../../../../core/services/workout.service';

/**
 * Entrenamiento sin terminar.
 *
 * El backend ya guardaba la sesión abierta y la app nunca lo decía: si salías a
 * mitad de una serie y volvías, no había forma de retomarla. Ahora la app lo
 * cuenta al abrirla y ofrece seguir donde estabas.
 *
 * Ocupa el sitio del héroe en vez de apilarse encima. Antes eran dos bloques
 * seguidos pidiendo lo mismo —"Seguir donde estaba" y justo debajo "Ir a la
 * rutina"— y había que leer los dos para decidir. Hay un solo trabajo pendiente
 * en cada momento, así que hay un solo bloque.
 */
@Component({
  selector: 'app-resume-session',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!--
      Forma de resguardo: las dos muescas laterales lo hacen leerse como un
      ticket de gimnasio y no como una tarjeta mas de las cuatro que hay debajo.
      Es la unica pieza de la pantalla con esta forma, y por eso se distingue
      sin necesidad de gritar mas fuerte que las demas.
    -->
    <section *ngIf="sesion() as s" class="ticket reanudar relative rounded-2xl
                    border border-accent/35 px-5 py-5" role="status">
      <!--
        El resplandor va en su propia capa recortada: la tarjeta NO puede llevar
        overflow-hidden o se comeria las muescas, que viven fuera de su borde.
      -->
      <div class="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden="true">
        <div class="absolute -left-16 -top-24 h-56 w-56 rounded-full bg-accent/15 blur-3xl"></div>
      </div>

      <div class="relative">
        <p class="m-0 flex items-center gap-2 text-sm font-semibold text-accent">
          <span class="pulso block h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true"></span>
          Lo dejaste a medias
        </p>

        <h2 class="m-0 mt-1.5 font-display text-[2.4rem] leading-none tracking-wide text-text-primary">
          {{ s.nombre }}
        </h2>

        <p class="m-0 mt-2 text-sm text-subtle">
          {{ s.series }} {{ s.series === 1 ? 'serie registrada' : 'series registradas' }}
          · empezado {{ s.hace }}
        </p>

        <div class="mt-5 flex items-center gap-4">
          <button type="button" (click)="reanudar(s.rutinaDiaId)"
                  class="btn-primary flex-1 py-3.5 text-base">
            Seguir donde estaba
          </button>
          <!-- Descartar es texto, no boton: no compite con la accion buena. -->
          <button type="button" (click)="descartar()"
                  class="border-0 bg-transparent p-0 text-sm text-subtle cursor-pointer transition-colors hover:text-text-primary">
            Ahora no
          </button>
        </div>
      </div>
    </section>
  `,
  styles: [`
    /*
     * Las muescas son dos circulos del color del fondo pegados a los lados. Se
     * hacen con pseudoelementos y no con un SVG recortado porque asi siguen
     * funcionando si cambia el alto de la tarjeta.
     */
    .ticket {
      background: linear-gradient(180deg,
        rgb(var(--accent) / 0.10) 0%,
        rgb(var(--surface)) 70%);
    }
    .ticket::before,
    .ticket::after {
      content: "";
      position: absolute;
      top: 50%;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: rgb(var(--canvas));
      transform: translateY(-50%);
    }
    .ticket::before { left: -9px; }
    .ticket::after  { right: -9px; }

    .reanudar { animation: entrar 380ms cubic-bezier(0.22, 1, 0.36, 1); }
    @keyframes entrar {
      from { opacity: 0; transform: translateY(-8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    /* Latido lento: señala que sigue vivo sin llamar la atención como una alarma. */
    .pulso { animation: latir 2.4s ease-in-out infinite; }
    @keyframes latir {
      0%, 100% { opacity: 1;   transform: scale(1); }
      50%      { opacity: .45; transform: scale(0.82); }
    }
    @media (prefers-reduced-motion: reduce) {
      .reanudar, .pulso { animation: none; }
    }
  `]
})
export class ResumeSession {

  /**
   * Avisa al panel de si hay algo pendiente, para que no pinte además el héroe
   * de "hoy toca". Es una salida y no una consulta al servicio desde el panel
   * porque quien sabe si hay sesión abierta es este componente.
   */
  @Output() pendiente = new EventEmitter<boolean>();

  private workoutService = inject(WorkoutService);
  private router = inject(Router);

  sesion = signal<{ rutinaDiaId: string; nombre: string; series: number; hace: string } | null>(null);

  constructor() {
    this.workoutService.getActiveSession().subscribe({
      next: (s) => {
        if (!s?.routineDay?.id) {
          this.pendiente.emit(false);
          return;
        }
        this.sesion.set({
          rutinaDiaId: s.routineDay.id,
          nombre: s.routineDay.name || 'Entrenamiento',
          series: (s.setLogs || []).length,
          hace: this.tiempoRelativo(s.startTime)
        });
        this.pendiente.emit(true);
      },
      // Un 404 aquí es lo normal: significa que no hay nada abierto.
      error: () => {
        this.sesion.set(null);
        this.pendiente.emit(false);
      }
    });
  }

  reanudar(rutinaDiaId: string): void {
    this.router.navigate(['/workout', rutinaDiaId]);
  }

  descartar(): void {
    // Solo se oculta el aviso. La sesión sigue abierta en el servidor: cerrarla
    // desde aquí borraría trabajo que el usuario no ha dicho que quiera tirar.
    this.sesion.set(null);
    this.pendiente.emit(false);
  }

  private tiempoRelativo(iso?: string): string {
    if (!iso) return 'hace un rato';
    const minutos = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutos < 2) return 'ahora mismo';
    if (minutos < 60) return `hace ${minutos} min`;
    const horas = Math.round(minutos / 60);
    if (horas < 24) return `hace ${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    const dias = Math.round(horas / 24);
    return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
  }
}
