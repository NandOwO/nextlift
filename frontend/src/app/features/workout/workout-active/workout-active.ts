import { Component, OnInit, OnDestroy, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';
import { LucideCheck, LucideChevronLeft, LucideChevronRight, LucideX, LucideRefreshCw, LucidePlay } from '@lucide/angular';
import { WorkoutService } from '../../../core/services/workout.service';
import { UnitsService } from '../../../core/services/units.service';
import { RoutineService } from '../../../core/services/routine.service';
import { Subscription, interval } from 'rxjs';
import { ExerciseSelectorComponent } from '../../routines/components/exercise-selector/exercise-selector';
import { RecordCelebration } from '../components/record-celebration/record-celebration';
import { ExerciseSheet } from '../../../shared/components/exercise-sheet/exercise-sheet';
import { mensajeDeError } from '../../../core/interceptors/auth.interceptor';
import { NotificationService } from '../../../core/services/notification.service';
import { OfflineSyncService } from '../../../core/services/offline-sync.service';
import { ConnectivityService } from '../../../core/services/connectivity.service';
import { RestTimerService } from '../../../core/services/rest-timer.service';
import { PreferencesService } from '../../../core/services/preferences.service';

@Component({
  selector: 'app-workout-active',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideCheck, LucideChevronLeft, LucideChevronRight, LucideX, LucideRefreshCw, LucidePlay, ExerciseSelectorComponent, RecordCelebration, ExerciseSheet, RouterModule],
  templateUrl: './workout-active.html',
  animations: [
    trigger('slideRight', [
      transition(':enter', [style({ transform: 'translateX(100%)' }), animate('0.3s ease-out', style({ transform: 'translateX(0)' }))]),
      transition(':leave', [animate('0.3s ease-in', style({ transform: 'translateX(-100%)' }))])
    ]),
    trigger('slideLeft', [
      transition(':enter', [style({ transform: 'translateX(-100%)' }), animate('0.3s ease-out', style({ transform: 'translateX(0)' }))]),
      transition(':leave', [animate('0.3s ease-in', style({ transform: 'translateX(100%)' }))])
    ]),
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
export class WorkoutActiveComponent implements OnInit, OnDestroy {

  /**
   * Kilos o libras. Solo afecta a lo que se ve y a lo que se escribe: los pesos
   * que salen hacia la API siguen siendo siempre kilos.
   */
  unidades = inject(UnitsService);

  /**
   * Vista de la sesion. Arranca en foco si el usuario lo tiene activado en sus
   * ajustes: un ejercicio a la vez, para usar el movil apoyado entre series.
   */
  viewMode: 'list' | 'focus' = 'list';
  
  routineDayId: string = '';
  sessionId: string = '';
  routineDay: any = null;
  recentSets: any = {};
  
  exercises: any[] = [];
  currentIndex: number = 0;
  
  // Timers
  globalSeconds: number = 0;
  globalTimerSub?: Subscription;
  
  
  loading: boolean = true;

  // --- Récord recién batido (alimenta la celebración) ---
  recordDisparador = 0;
  recordPeso = 0;
  recordReps = 0;
  recordEjercicio = '';

  finishing: boolean = false;

  /** Serie cuya ayuda del RPE esta abierta; solo una a la vez. */
  ayudaRpeSet: any = null;

  /** Escala de RPE con su etiqueta visible (Actividad 4 de la evaluacion). */
  readonly opcionesRpe = [
    { valor: 6, etiqueta: 'Fácil', reserva: 'te quedaban 4 o más repeticiones' },
    { valor: 7, etiqueta: 'Medio', reserva: 'te quedaban 3 repeticiones' },
    { valor: 8, etiqueta: 'Duro', reserva: 'te quedaban 2 repeticiones' },
    { valor: 9, etiqueta: 'Muy duro', reserva: 'te quedaba 1 repetición' },
    { valor: 10, etiqueta: 'Al fallo', reserva: 'no podías hacer ni una más' },
  ];

  reservaRpe(valor: number): string {
    return this.opcionesRpe.find(o => o.valor === valor)?.reserva ?? '';
  }

  alternarAyudaRpe(set: any) {
    this.ayudaRpeSet = this.ayudaRpeSet === set ? null : set;
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private workoutService: WorkoutService,
    private routineService: RoutineService,
    private notificaciones: NotificationService,
    public sync: OfflineSyncService,
    public conexion: ConnectivityService,
    public rest: RestTimerService,
    public prefs: PreferencesService
  ) {}

  ngOnInit() {
    this.routineDayId = this.route.snapshot.paramMap.get('routineDayId') || '';
    if (!this.routineDayId) {
      this.router.navigate(['/rutinas']);
      return;
    }

    this.startWorkout();
  }

  ngOnDestroy() {
    if (this.globalTimerSub) this.globalTimerSub.unsubscribe();
    this.rest.parar();
  }

  startWorkout() {
    this.workoutService.startSession(this.routineDayId).subscribe({
      next: (session: any) => {
        this.sessionId = session.id;
        this.routineDay = session.routineDay;
        // La rutina llega intacta; las sustituciones de ESTA sesión se aplican
        // encima. El backend ya no reescribe la plantilla al cambiar un ejercicio.
        const sustituciones = new Map<string, any>(
          (session.exerciseSwaps || []).map((s: any) => [s.originalExerciseId, s.replacement] as [string, any])
        );

        // Las series ya registradas se reconstruyen desde el servidor.
        // Antes se creaban siempre en blanco ignorando session.setLogs: al
        // volver de otra pantalla se perdia todo lo marcado y se podia
        // registrar la misma serie dos veces.
        const registradas = this.agruparSeriesRegistradas(session.setLogs || []);

        this.exercises = this.routineDay.exercises.map((ex: any) => {
          const ejercicio = sustituciones.get(ex.exercise.id) ?? ex.exercise;
          // Se buscan por el ejercicio que se hizo de verdad, que tras una
          // sustitucion no es el de la plantilla.
          const hechas = registradas.get(ejercicio.id) ?? registradas.get(ex.exercise.id) ?? [];

          // Si se anadieron series extra, la lista crece para acogerlas.
          const total = Math.max(ex.targetSets || 0, hechas.length);

          return {
            ...ex,
            exercise: ejercicio,
            sets: Array.from({ length: total }).map((_, i) => {
              const log = hechas[i];
              if (!log) {
                return {
                  setNumber: i + 1, weightKg: 0, reps: 0, rpe: 8,
                  completed: false, isWarmup: false, pendiente: false, id: null
                };
              }
              return {
                setNumber: log.setNumber ?? i + 1,
                weightKg: log.weightKg ?? 0,
                reps: log.reps ?? 0,
                rpe: log.rpe ?? 8,
                completed: true,
                isWarmup: !!log.isWarmup,
                pendiente: false,
                id: log.id ?? null
              };
            })
          };
        });
        
        // El backend envía un instante ISO-8601 con zona, así que Date lo
        // interpreta sin ambigüedad. Antes llegaba una fecha sin zona y había
        // que adivinar el formato pegándole una "Z" o leyendo un array.
        const startTime = session.startTime ? new Date(session.startTime).getTime() : Date.now();
        
        this.globalTimerSub = interval(1000).subscribe(() => {
          this.globalSeconds = Math.floor((Date.now() - startTime) / 1000);
          if (this.globalSeconds < 0) this.globalSeconds = 0;
        });

        // Se retoma en el primer ejercicio sin terminar. Volver siempre al
        // primero obligaba a recorrer de nuevo lo ya hecho.
        this.currentIndex = this.primerEjercicioPendiente();

        if (this.prefs.valor.modoFoco && this.exercises.length) {
          this.viewMode = 'focus';
        }

        this.loadRecentSets();
      },
      error: (err: any) => {
        this.notificaciones.error(mensajeDeError(err, 'No se pudo iniciar el entrenamiento.'));
        this.router.navigate(['/rutinas']);
      }
    });
  }

  /** Series ya registradas, agrupadas por ejercicio y ordenadas por numero. */
  private agruparSeriesRegistradas(logs: any[]): Map<string, any[]> {
    const porEjercicio = new Map<string, any[]>();
    for (const log of logs) {
      if (!log?.exerciseId) continue;
      if (!porEjercicio.has(log.exerciseId)) porEjercicio.set(log.exerciseId, []);
      porEjercicio.get(log.exerciseId)!.push(log);
    }
    for (const lista of porEjercicio.values()) {
      lista.sort((a, b) => (a.setNumber ?? 0) - (b.setNumber ?? 0));
    }
    return porEjercicio;
  }

  /** Indice del primer ejercicio con series pendientes; 0 si estan todos hechos. */
  private primerEjercicioPendiente(): number {
    const i = this.exercises.findIndex(ex => !this.isExerciseCompleted(ex));
    return i >= 0 ? i : 0;
  }

  loadRecentSets() {
    this.workoutService.getRecentSets(this.routineDayId).subscribe({
      next: (recentSets: any) => {
        this.recentSets = recentSets;
        this.prefillSets();
        this.loading = false;
      },
      error: () => {
        // No es fatal: solo significa que no hay sugerencias de peso previo.
        this.loading = false;
      }
    });
  }

  prefillSets() {
    this.exercises.forEach(ex => {
      const recent = this.recentSets[ex.exercise.id];
      if (recent) {
        const targetMin = parseInt(ex.targetReps.split('-')[0]) || 0;
        const targetMax = ex.targetReps.includes('-') ? parseInt(ex.targetReps.split('-')[1]) : targetMin;
        
        let suggestedWeight = recent.weightKg;
        if (recent.reps >= targetMax && recent.rpe < 9) {
          suggestedWeight += 2.5; // Progressive overload
          ex.recommendation = `La vez pasada lograste ${recent.reps} reps. Intenta subir a `
            + `${this.unidades.pesoConUnidad(suggestedWeight)}.`;
          ex.recommendationType = 'up';
        } else if ((recent.reps < targetMin || recent.rpe >= 9) && suggestedWeight > 0) {
          suggestedWeight = Math.max(0, suggestedWeight - 2.5); // Deload
          ex.recommendation = `Te faltaron repeticiones. Sugerimos bajar a `
            + `${this.unidades.pesoConUnidad(suggestedWeight)}.`;
          ex.recommendationType = 'down';
        } else if ((recent.reps < targetMin || recent.rpe >= 9) && suggestedWeight === 0) {
          ex.recommendation = `Te faltaron repeticiones. Intenta probar una variante más fácil (asistida).`;
          ex.recommendationType = 'down';
        } else {
          ex.recommendation = `Mantén el peso e intenta sacar más repeticiones si puedes.`;
          ex.recommendationType = 'maintain';
        }

        // Solo las series aun no hechas: sobrescribir una ya registrada con una
        // sugerencia borraria el dato real.
        ex.sets.forEach((set: any) => {
          if (set.completed) return;
          set.weightKg = suggestedWeight;
          set.reps = targetMin;
        });
      }
    });
  }

  get currentExercise() {
    return this.exercises[this.currentIndex];
  }

  openFocusMode(index: number) {
    this.currentIndex = index;
    this.viewMode = 'focus';
  }

  backToList() {
    this.viewMode = 'list';
  }

  /**
   * Sale del entrenamiento SIN cerrarlo. La sesion queda abierta en el servidor
   * y al volver a entrar se retoma donde estaba, con las series ya registradas.
   */
  async salirSinTerminar() {
    const salir = await this.notificaciones.confirmar({
      titulo: 'Salir del entrenamiento',
      mensaje: 'La sesión se queda abierta y podrás retomarla donde la dejaste. Lo que ya has registrado no se pierde.',
      aceptar: 'Salir',
      cancelar: 'Seguir entrenando'
    });
    if (salir) {
      this.router.navigate(['/rutinas']);
    }
  }

  async nextExercise() {
    if (!this.isExerciseCompleted(this.currentExercise)) {
      const seguir = await this.notificaciones.confirmar({
        titulo: 'Ejercicio sin terminar',
        mensaje: 'Todavía te quedan series de este ejercicio. ¿Pasas al siguiente igualmente?',
        aceptar: 'Pasar al siguiente',
        cancelar: 'Seguir aquí'
      });
      if (!seguir) return;
    }

    if (this.currentIndex < this.exercises.length - 1) {
      this.currentIndex++;
    } else {
      this.backToList();
    }
  }

  prevExercise() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
    }
  }

  isExerciseCompleted(ex: any): boolean {
    if (!ex || !ex.sets || ex.sets.length === 0) return false;
    return ex.sets.every((s: any) => s.completed);
  }
  
  getCompletedExercisesCount(): number {
    return this.exercises.filter(ex => this.isExerciseCompleted(ex)).length;
  }

  canCompleteSet(setIndex: number): boolean {
    if (setIndex === 0) return true;
    return this.currentExercise.sets[setIndex - 1].completed;
  }

  toggleSet(set: any, index: number) {
    if (set.completed) {
      return; 
    }

    if (!this.canCompleteSet(index)) {
      this.notificaciones.aviso('Marca antes la serie anterior.', 'Serie fuera de orden');
      return;
    }

    set.completed = true;

    // Pasa por el servicio de sincronizacion: si hay red va directo, y si no,
    // la serie se guarda en el movil y sube sola al recuperar cobertura. La
    // pantalla no necesita saber en cual de los dos casos esta.
    this.sync.registrarSerie(this.sessionId, {
      exerciseId: this.currentExercise.exercise.id,
      setNumber: set.setNumber,
      weightKg: set.weightKg,
      reps: set.reps,
      rpe: set.rpe,
      isWarmup: set.isWarmup
    }).then(({ serie, pendiente }) => {
      set.id = serie.id;
      set.pendiente = pendiente;

      if (serie.personalRecord) {
        // El backend ya ha comprobado que bate la marca previa y que no es
        // calentamiento. Aqui solo se celebra.
        this.recordPeso = set.weightKg;
        this.recordReps = set.reps;
        this.recordEjercicio = this.currentExercise?.exercise?.name ?? '';
        this.recordDisparador++;
      }
    }).catch((err: any) => {
      // Solo llega aqui si el SERVIDOR ha rechazado la serie. Un corte de red
      // no cae por aqui: se encola. Por eso aqui si se revierte la marca.
      set.completed = false;
      this.notificaciones.error(mensajeDeError(err, 'No se pudo guardar la serie.'));
    });

    // Start rest timer
    const rest = this.currentExercise.restSeconds || 90;
    this.startRestTimer(rest);
  }

  toggleWarmup(set: any) {
    if (set.completed) return;
    set.isWarmup = !set.isWarmup;
  }

  addExtraSet() {
    const ex = this.currentExercise;
    const lastSet = ex.sets[ex.sets.length - 1];
    ex.sets.push({
      setNumber: ex.sets.length + 1,
      weightKg: lastSet ? lastSet.weightKg : 0,
      reps: lastSet ? lastSet.reps : 0,
      rpe: 8,
      completed: false,
      isWarmup: false,
      id: null
    });
  }

  @ViewChild('exerciseSelector') selector!: ExerciseSelectorComponent;

  openSwapModal() {
    if (this.selector) {
      this.selector.handleOpen(); // Esto resetea los filtros
      
      // Aplicar filtro después de abrir
      if (this.currentExercise?.exercise?.primaryMuscleGroup) {
        this.selector.filterMuscle = this.currentExercise.exercise.primaryMuscleGroup;
        this.selector.filterResults();
      }
    }
  }

  handleSwap(selectedExs: any[]) {
    if (!selectedExs || selectedExs.length === 0) return;
    const newEx = selectedExs[0];
    const oldExId = this.currentExercise.exercise.id;
    
    this.workoutService.swapExercise(this.sessionId, oldExId, newEx.id).subscribe({
      next: () => {
        // Solo cambia lo que se muestra: las series ya registradas conservan su
        // ejercicio original y la rutina guardada no se ha tocado.
        this.currentExercise.exercise = newEx;
        this.notificaciones.info(`Ahora harás ${newEx.name}. Tu rutina guardada no cambia.`, 'Ejercicio sustituido');
      },
      error: (err: any) => {
        this.notificaciones.error(mensajeDeError(err, 'No se pudo sustituir el ejercicio.'));
      }
    });
  }

  startRestTimer(seconds: number) {
    // El servicio guarda el instante de fin y calcula lo que queda contra el
    // reloj, en vez de restar un segundo cada segundo. Asi el descanso sigue
    // siendo correcto aunque se bloquee el movil o se cambie de app.
    this.rest.iniciar(seconds);
  }

  closeRestTimer() {
    this.rest.saltar();
  }

  /** Suma o resta tiempo al descanso en curso. */
  ajustarDescanso(segundos: number) {
    this.rest.ajustar(segundos);
  }

  /**
   * Qué toca después del descanso. Saberlo mientras esperas evita el momento de
   * "¿y ahora cuál era?" al levantarte.
   */
  siguienteEjercicio(): string {
    const actual = this.currentExercise;
    if (!actual) return '';
    if (!this.isExerciseCompleted(actual)) {
      return `${actual.exercise?.name} · serie ${this.seriesHechas(actual) + 1}`;
    }
    const siguiente = this.exercises[this.currentIndex + 1];
    return siguiente?.exercise?.name ?? '';
  }

  private seriesHechas(ex: any): number {
    return (ex?.sets ?? []).filter((s: any) => s.completed).length;
  }

  formatTime(totalSeconds: number): string {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  async finishWorkout() {
    const todoHecho = this.exercises.every(ex => this.isExerciseCompleted(ex));
    const pendientes = this.exercises.length - this.getCompletedExercisesCount();

    const terminar = await this.notificaciones.confirmar({
      titulo: todoHecho ? 'Terminar entrenamiento' : 'Aún te quedan ejercicios',
      mensaje: todoHecho
        ? 'Se guardará la sesión y verás el resumen.'
        : `Te ${pendientes === 1 ? 'queda 1 ejercicio' : `quedan ${pendientes} ejercicios`} sin completar. Se guardará lo que ya has registrado.`,
      aceptar: 'Terminar',
      cancelar: 'Seguir entrenando'
    });
    if (!terminar) return;

    this.finishing = true;
    this.workoutService.finishSession(this.sessionId).subscribe({
      next: () => {
        this.router.navigate(['/workout-summary', this.sessionId]);
      },
      error: (err: any) => {
        this.finishing = false;
        this.notificaciones.error(mensajeDeError(err, 'No se pudo terminar la sesión.'));
      }
    });
  }
}
