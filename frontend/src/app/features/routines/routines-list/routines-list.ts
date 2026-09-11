import { inject, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { LucideDumbbell, LucideCalendar, LucideChevronRight, LucidePlus, LucideSparkles } from '@lucide/angular';
import { NotificationService } from '../../../core/services/notification.service';
import { mensajeDeError } from '../../../core/interceptors/auth.interceptor';
import { RoutineService } from '../../../core/services/routine.service';
import { AuthService } from '../../../core/services/auth.service';
import { NextWorkoutService } from '../../../core/services/next-workout.service';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-routines-list',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideDumbbell, LucideCalendar, LucideChevronRight, LucidePlus, LucideSparkles],
  templateUrl: './routines-list.html',
  animations: [
    trigger('fade', [
      transition(':enter', [style({ opacity: 0 }), animate('0.2s', style({ opacity: 1 }))]),
      transition(':leave', [animate('0.2s', style({ opacity: 0 }))])
    ]),
    trigger('slideUp', [
      transition(':enter', [style({ transform: 'translateY(100%)' }), animate('0.3s cubic-bezier(0.175, 0.885, 0.32, 1.2)', style({ transform: 'translateY(0)' }))]),
      transition(':leave', [animate('0.3s cubic-bezier(0.4, 0.0, 0.2, 1)', style({ transform: 'translateY(100%)' }))])
    ])
  ]
})
export class RoutinesList implements OnInit, OnDestroy {

  private notificaciones = inject(NotificationService);
  private siguiente = inject(NextWorkoutService);

  routines: any[] = [];

  /** La que estas siguiendo ahora, si hay alguna. */
  activa: any = null;
  /** El resto: sirven de archivo y para volver a activarlas. */
  guardadas: any[] = [];
  loading = true;
  isGenerating = false;

  /**
   * Generar tarda entre dos y diez segundos: hay que leer el perfil, traer el
   * catalogo de la zona y componer cada dia. Con el boton cambiando de texto y
   * nada mas, la pantalla parecia colgada y la gente volvia a pulsar.
   *
   * Estos son los pasos reales del servidor, no un relleno: se van mostrando
   * para que la espera tenga forma.
   */
  pasosGeneracion = [
    'Leyendo tu perfil y tu objetivo…',
    'Buscando los básicos de cada día…',
    'Ajustando series, repeticiones y descansos…',
    'Casi está…'
  ];
  pasoGeneracion = 0;
  private relojPasos?: ReturnType<typeof setInterval>;

  generatedRoutine: any = null;

  constructor(
    private router: Router, 
    private routineService: RoutineService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadRoutines();
  }

  loadRoutines() {
    this.loading = true;
    this.routineService.getUserRoutines().subscribe({
      next: (data) => {
        this.routines = data.map(r => ({
          ...r,
          name: r.title,
          routineType: r.description,
          daysPerWeek: r.days?.length || 0
        })) as any;

        // Separadas por si estan activas. Antes era una lista plana de quince
        // tarjetas identicas y no habia forma de saber cual estabas siguiendo,
        // que es lo primero que se busca al abrir esta pantalla.
        this.activa = this.routines.find(r => r.isActive) ?? null;
        this.guardadas = this.routines.filter(r => !r.isActive);

        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load routines', err);
        this.loading = false;
      }
    });
  }

  /**
   * La etiqueta de la tarjeta.
   *
   * El backend guarda la descripcion como frase larga ("Generada basada en tu
   * nivel (intermedio) y meta (hipertrofia)"), que en mayusculas y en naranja
   * ocupaba tres lineas y hacia que todas las rutinas parecieran la misma. Aqui
   * se resume, y se distingue lo generado de lo hecho a mano: son dos cosas
   * distintas y merecen colores distintos.
   */
  etiqueta(rutina: any): { texto: string; generada: boolean } {
    // routineType es el campo ya mapeado de la lista; description, el crudo
    // que llega al abrir la hoja de una rutina recien generada.
    const desc: string = rutina?.routineType || rutina?.description || '';
    const m = desc.match(/nivel \(([^)]+)\).*?meta \(([^)]+)\)/i);

    if (m) {
      return { texto: `Generada · nivel ${m[1]}, meta ${m[2]}`, generada: true };
    }
    if (desc && !/personalizada/i.test(desc)) {
      return { texto: desc, generada: /generad/i.test(desc) };
    }
    return { texto: 'Personalizada', generada: false };
  }

  /** El id de la que se está activando, para deshabilitar los botones mientras. */
  activandoId: string | null = null;

  /**
   * Cambia cuál es la rutina que sigues.
   *
   * Se pregunta antes porque esto no solo mueve una tarjeta de sección: la
   * rutina activa es la que propone Inicio y a la que va el botón de entrenar
   * de la barra inferior. Cambiarla en silencio desde una lista sería una
   * sorpresa la próxima vez que se pulse entrenar.
   */
  async activar(rutina: any) {
    if (this.activandoId) return;

    const anterior = this.activa;
    const seguir = await this.notificaciones.confirmar({
      titulo: 'Cambiar de rutina',
      mensaje: `«${rutina.name}» pasará a ser tu rutina activa: es la que verás en Inicio `
        + 'y a la que te lleva el botón de entrenar.'
        + (anterior ? ` «${anterior.name}» se queda guardada, no se borra.` : ''),
      aceptar: 'Seguir esta',
      cancelar: 'Cancelar'
    });
    if (!seguir) return;

    this.activandoId = rutina.id;
    this.routineService.activarRutina(rutina.id).subscribe({
      next: () => {
        this.activandoId = null;

        // Se reordena en local en vez de volver a pedir la lista: el servidor
        // ha hecho exactamente esto y recargar dejaría la pantalla en blanco un
        // instante por el spinner de loadRoutines().
        this.routines.forEach(r => r.isActive = r.id === rutina.id);
        this.activa = this.routines.find(r => r.isActive) ?? null;
        this.guardadas = this.routines.filter(r => !r.isActive);

        // La barra inferior guarda la rutina activa en señales desde el
        // arranque. Sin esto, el botón de entrenar seguiría llevando al día de
        // la rutina anterior.
        this.siguiente.cargar();

        this.notificaciones.exito(`Ahora sigues «${rutina.name}».`);
      },
      error: (err) => {
        this.activandoId = null;
        this.notificaciones.error(mensajeDeError(err, 'No se pudo cambiar la rutina activa.'));
      }
    });
  }

  createNewRoutine() {
    this.router.navigate(['/rutinas', 'nueva', 'editar']);
  }

  /**
   * Genera una rutina a partir del perfil.
   *
   * Antes se lanzaba en cuanto se tocaba el boton, sin decir en que se basa ni
   * que iba a pasar con la rutina que ya tenias. Ahora se explica y se pide
   * confirmacion: generar cambia cual es tu rutina activa, y eso no deberia
   * ocurrir de forma silenciosa.
   */
  async generateRoutine() {
    if (this.isGenerating) return;

    const tieneActiva = this.routines.some(r => r.isActive);

    const seguir = await this.notificaciones.confirmar({
      titulo: 'Generar una rutina',
      mensaje: tieneActiva
        ? 'Se creará una rutina nueva a partir de tu nivel, tu objetivo y los días '
          + 'que entrenas. Pasará a ser tu rutina activa; la que tienes ahora se '
          + 'conserva, pero deja de estar activa.'
        : 'Se creará una rutina a partir de tu nivel, tu objetivo y los días que '
          + 'entrenas, tal como los indicaste en el cuestionario inicial.',
      aceptar: 'Generar',
      cancelar: 'Cancelar'
    });
    if (!seguir) return;

    this.empezarEspera();
    this.routineService.generateRoutine().subscribe({
      next: (routine) => {
        this.terminarEspera();
        this.generatedRoutine = routine;
      },
      error: (err) => {
        this.terminarEspera();
        this.notificaciones.error(mensajeDeError(err, 'No se pudo generar la rutina.'));
      }
    });
  }

  private empezarEspera() {
    this.isGenerating = true;
    this.pasoGeneracion = 0;

    // El ultimo paso se queda fijo: inventar progreso que no existe seria peor
    // que no decir nada.
    this.relojPasos = setInterval(() => {
      if (this.pasoGeneracion < this.pasosGeneracion.length - 1) {
        this.pasoGeneracion++;
      }
    }, 1400);
  }

  private terminarEspera() {
    this.isGenerating = false;
    clearInterval(this.relojPasos);
    this.relojPasos = undefined;
  }

  ngOnDestroy() {
    clearInterval(this.relojPasos);
  }

  closePreview() {
    this.generatedRoutine = null;
    this.loadRoutines();
  }

  getGeneratedTotalExercises(): number {
    if (!this.generatedRoutine?.days) return 0;
    return this.generatedRoutine.days.reduce((total: number, day: any) => total + (day.exercises?.length || 0), 0);
  }
}
