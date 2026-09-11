import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { RoutineService } from './routine.service';
import { WorkoutService } from './workout.service';

/**
 * Qué toca entrenar ahora mismo, para quien lo pregunte.
 * <p>
 * Vivía dentro del panel de inicio, que era el único sitio desde donde se podía
 * empezar a entrenar. Con el botón de la barra inferior hace falta la misma
 * respuesta desde cualquier pantalla, y duplicar la rotación en dos sitios es
 * garantía de que un día dejen de coincidir.
 *
 * Responde a tres cosas en este orden:
 *   1. ¿Hay una sesión a medias? Entonces lo que toca es retomarla.
 *   2. ¿Hay rutina activa? Toca el día siguiente al último que completaste.
 *   3. Si no hay nada, no hay nada que empezar: se manda a crear una rutina.
 */
@Injectable({ providedIn: 'root' })
export class NextWorkoutService {

  private routineService = inject(RoutineService);
  private workoutService = inject(WorkoutService);
  private router = inject(Router);

  readonly rutina = signal<any | null>(null);
  readonly dia = signal<any | null>(null);

  /** Id del día de la sesión abierta, si la hay. */
  readonly pendiente = signal<string | null>(null);

  readonly cargado = signal(false);

  /** Cuántos ejercicios tiene el día de hoy. */
  readonly ejercicios = computed(() => this.dia()?.exercises?.length ?? 0);

  /**
   * Duración aproximada: series x (tiempo de serie + descanso).
   * Antes la pantalla mostraba "~45 min" fijo para cualquier rutina.
   */
  readonly duracion = computed(() => {
    const ejs = this.dia()?.exercises;
    if (!ejs?.length) return 45;

    const segundos = ejs.reduce((total: number, ex: any) => {
      const series = ex.targetSets || 3;
      const descanso = ex.restSeconds ?? 90;
      return total + series * (40 + descanso);
    }, 0);

    return Math.max(15, Math.round(segundos / 60 / 5) * 5);
  });

  /** Lo que pondría un botón que solo dice qué va a pasar. */
  readonly etiqueta = computed(() => {
    if (this.pendiente()) return 'Seguir';
    if (this.dia()) return 'Entrenar';
    return 'Crear rutina';
  });

  /**
   * Carga el estado. Se puede llamar varias veces; la barra inferior lo pide al
   * arrancar y el panel lo refresca cuando cambia la rutina activa.
   */
  cargar(): void {
    forkJoin({
      rutinas: this.routineService.getUserRoutines().pipe(catchError(() => of([] as any[]))),
      sesiones: this.workoutService.getUserSessions(0, 4).pipe(catchError(() => of([] as any[]))),
      abierta: this.workoutService.getActiveSession().pipe(catchError(() => of(null as any)))
    }).subscribe(({ rutinas, sesiones, abierta }) => {
      this.pendiente.set(abierta?.routineDay?.id ?? null);

      const activa = (rutinas ?? []).find((r: any) => r.isActive) ?? (rutinas ?? [])[0] ?? null;
      this.rutina.set(activa);

      const dias = activa?.days ?? [];
      if (!dias.length) {
        this.dia.set(null);
        this.cargado.set(true);
        return;
      }

      // El dia siguiente al ultimo que se entreno. Sin historial, el primero.
      const ultimo = sesiones?.[0]?.routineDay?.id;
      const i = ultimo ? dias.findIndex((d: any) => d.id === ultimo) : -1;
      this.dia.set(i >= 0 ? dias[(i + 1) % dias.length] : dias[0]);

      this.cargado.set(true);
    });
  }

  /**
   * Lleva a donde toque. Retomar gana a empezar: si dejaste algo a medias, lo
   * que quieres es seguirlo, no abrir otra sesion encima.
   */
  ir(): void {
    const aMedias = this.pendiente();
    if (aMedias) {
      this.router.navigate(['/workout', aMedias]);
      return;
    }

    const hoy = this.dia();
    if (hoy?.id) {
      this.router.navigate(['/workout', hoy.id]);
      return;
    }

    this.router.navigate(['/rutinas']);
  }
}
