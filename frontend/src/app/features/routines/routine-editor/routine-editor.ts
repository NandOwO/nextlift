import { inject, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { 
  LucideSave, LucidePlus, LucideShare2, LucideArrowLeft, LucideTrash2, LucideX, LucidePencil, LucideSparkles, LucideDumbbell
} from '@lucide/angular';
import { ExerciseSelectorComponent } from '../components/exercise-selector/exercise-selector';
import { ExerciseItemComponent } from '../components/exercise-item/exercise-item';
import { ExerciseSheet } from '../../../shared/components/exercise-sheet/exercise-sheet';
import { ShareSheetComponent } from '../components/share-sheet/share-sheet';
import { RoutineService } from '../../../core/services/routine.service';
import { AuthService } from '../../../core/services/auth.service';
import { Routine, RoutineDay, RoutineExercise } from '../../../shared/models/routine.model';
import { mensajeDeError } from '../../../core/interceptors/auth.interceptor';
import { PreferencesService } from '../../../core/services/preferences.service';
import { ExerciseSuggestion } from '../../../shared/models/suggestion.model';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-routine-editor',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, DragDropModule,
    ExerciseSelectorComponent, ExerciseItemComponent, ShareSheetComponent, ExerciseSheet,
    LucideSave, LucidePlus, LucideShare2, LucideArrowLeft, LucideTrash2, LucideX, LucidePencil, LucideSparkles, LucideDumbbell
  ],
  templateUrl: './routine-editor.html',
  styleUrls: ['./routine-editor.css'],
  animations: [
    trigger('fade', [
      transition(':enter', [style({ opacity: 0 }), animate('0.2s', style({ opacity: 1 }))]),
      transition(':leave', [animate('0.2s', style({ opacity: 0 }))])
    ]),
    trigger('slideUp', [
      transition(':enter', [style({ transform: 'translateY(100%)' }), animate('0.3s cubic-bezier(0.175, 0.885, 0.32, 1.2)', style({ transform: 'translateY(0)' }))]),
      transition(':leave', [animate('0.3s cubic-bezier(0.4, 0.0, 0.2, 1)', style({ transform: 'translateY(100%)' }))])
    ]),
    trigger('scaleIn', [
      transition(':enter', [style({ transform: 'scale(0.95)', opacity: 0 }), animate('0.2s cubic-bezier(0.175, 0.885, 0.32, 1.2)', style({ transform: 'scale(1)', opacity: 1 }))]),
      transition(':leave', [animate('0.2s', style({ transform: 'scale(0.95)', opacity: 0 }))])
    ])
  ]
})
export class RoutineEditor implements OnInit {

  /** Ajustes del entrenamiento; el interruptor de modo foco los lee y escribe. */
  prefs = inject(PreferencesService);

  routineName: string = 'Nueva Rutina';
  fullRoutineData: any = null; // Store full routine for sharing
  showShareSheet = false;
  isGeneratingImage = false;

  openShare() {
    this.showShareSheet = true;
  }

  generateImage() {
    this.showShareSheet = false;
    this.isGeneratingImage = true;
    
    // Allow DOM to render the hidden view
    setTimeout(() => {
      const node = document.getElementById('routine-share-preview-canvas');
      if (node) {
        import('html-to-image').then(htmlToImage => {
          htmlToImage.toPng(node, { pixelRatio: 2, backgroundColor: '#1E1E1E' })
            .then((dataUrl) => {
              this.isGeneratingImage = false;
              // Trigger download
              const link = document.createElement('a');
              link.download = `${this.routineName}-nexlift.png`;
              link.href = dataUrl;
              link.click();
            })
            .catch((err) => {
              console.error('Error generating image', err);
              this.isGeneratingImage = false;
            });
        });
      } else {
        this.isGeneratingImage = false;
      }
    }, 500);
  }

  routineId = '';
  isSaving = false;
  saveError = '';
  deleteError = '';

  days: { id: string, label: string, exercises: any[] }[] = [];
  activeDayId = '';
  
  showDaySelector = false;
  selectedDaysCount = 3;

  // State for superset mode
  isSupersetMode = false;
  supersetSelection: string[] = [];

  isSelectorOpen = false;

  get currentDay() {
    return this.days.find(d => d.id === this.activeDayId);
  }

  get exercises() {
    return this.currentDay?.exercises || [];
  }

  set exercises(val: any[]) {
    if (this.currentDay) {
      this.currentDay.exercises = val;
    }
  }

  constructor(
    private route: ActivatedRoute, 
    private router: Router,
    private routineService: RoutineService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.routineId = params.get('id') || '';
      if (this.routineId === 'nueva') {
        this.showDaySelector = true;
      } else {
        // Load an existing routine
        this.isLoading = true;
        this.routineService.getRoutineById(this.routineId).subscribe({
          next: (routine) => {
            this.isLoading = false;
            this.fullRoutineData = routine;
            this.routineName = routine.title;
            
            // Map days
            if (routine.days && routine.days.length > 0) {
              this.days = routine.days.map((day: any) => ({
                id: day.id || 'day' + Math.random().toString(36).substring(2, 9),
                label: day.name || 'Día',
                exercises: (day.exercises ?? []).map((ex: RoutineExercise) => ({
                  internal_id: ex.id || Math.random().toString(36).substring(2, 9),
                  exercise_name: ex.exercise?.name,
                  image_url: ex.exercise?.imageUrl || '',
                  target_sets: ex.targetSets || 3,
                  target_reps_min: ex.targetReps ? parseInt(ex.targetReps.split('-')[0]) || 8 : 8,
                  target_reps_max: ex.targetReps && ex.targetReps.includes('-') ? parseInt(ex.targetReps.split('-')[1]) || 12 : 12,
                  rest_seconds: ex.restSeconds ?? 90,
                  superset_group_id: ex.supersetGroupId || null,
                  exercise_id: ex.exercise?.id
                }))
              }));
              this.activeDayId = this.days[0].id;
            } else {
              this.days = [{ id: 'day1', label: 'Día 1', exercises: [] }];
              this.activeDayId = 'day1';
            }
          },
          error: (err) => {
            this.isLoading = false;
            this.saveError = mensajeDeError(err, 'No se pudo cargar la rutina.');
          }
        });
      }
    });
  }

  generateDays() {
    this.days = Array.from({ length: this.selectedDaysCount }, (_, i) => ({
      id: 'day' + (i + 1),
      label: 'Día ' + (i + 1),
      exercises: []
    }));
    this.activeDayId = this.days[0].id;
    this.showDaySelector = false;
  }

  addDay() {
    if (this.days.length >= 7) return;
    const newDayId = 'day' + Date.now();
    this.days.push({ id: newDayId, label: 'Día ' + (this.days.length + 1), exercises: [] });
    this.activeDayId = newDayId;
  }

  deleteDay(dayId: string) {
    if (this.days.length <= 1) return; // Can't delete the last day
    this.days = this.days.filter(d => d.id !== dayId);
    if (this.activeDayId === dayId) {
      this.activeDayId = this.days[0].id;
    }
  }

  // Handle Drag & Drop
  drop(event: CdkDragDrop<any[]>) {
    moveItemInArray(this.exercises, event.previousIndex, event.currentIndex);
  }

  // Handle Exercise Updates
  updateExercise(updatedEx: any) {
    const index = this.exercises.findIndex(e => e.internal_id === updatedEx.internal_id);
    if (index !== -1) {
      this.exercises[index] = updatedEx;
    }
  }

  removeExercise(exId: string) {
    this.exercises = this.exercises.filter(e => e.internal_id !== exId);
  }

  // Superset Logic
  toggleSupersetSelection(exId: string) {
    if (this.supersetSelection.includes(exId)) {
      this.supersetSelection = this.supersetSelection.filter(id => id !== exId);
    } else {
      this.supersetSelection.push(exId);
    }
  }

  confirmSuperset() {
    if (this.supersetSelection.length < 2) return;
    const newGroupId = 'super' + Math.random().toString(36).substring(2, 7);
    this.exercises = this.exercises.map(ex => {
      if (this.supersetSelection.includes(ex.internal_id)) {
        return { ...ex, superset_group_id: newGroupId };
      }
      return ex;
    });
    this.isSupersetMode = false;
    this.supersetSelection = [];
  }

  unlinkSuperset(exId: string) {
    const ex = this.exercises.find(e => e.internal_id === exId);
    if (!ex || !ex.superset_group_id) return;
    
    // Unlink just this exercise
    this.exercises = this.exercises.map(e => 
      e.internal_id === exId ? { ...e, superset_group_id: null } : e
    );

    // If only one exercise left in the group, unlink it too
    const remainingInGroup = this.exercises.filter(e => e.superset_group_id === ex.superset_group_id);
    if (remainingInGroup.length === 1) {
      this.exercises = this.exercises.map(e => 
        e.internal_id === remainingInGroup[0].internal_id ? { ...e, superset_group_id: null } : e
      );
    }
  }

  // ---------------------------------------------------------------
  // Revision del dia: que le falta
  // ---------------------------------------------------------------

  /**
   * Anadir ejercicios es facil; saber si el dia tiene sentido, no. Esto le
   * pregunta al servidor que patron falta (un tiron, un movimiento de cadera),
   * que musculo de la zona se queda fuera y que variante rara tiene un
   * equivalente normal. Cada propuesta llega con su motivo.
   */
  sugerencias: ExerciseSuggestion[] = [];
  cargandoSugerencias = false;
  errorSugerencias = '';
  hojaSugerencias = false;

  /**
   * Cuantas se han descartado en esta revision.
   *
   * Sin este contador, descartarlas todas dejaba la lista vacia y la pantalla
   * felicitaba por un dia perfecto que en realidad no se habia tocado. Son dos
   * finales distintos y tienen que decir cosas distintas.
   */
  descartadas = 0;
  aceptadas = 0;

  /** El analisis necesita la rutina guardada: se hace en el servidor. */
  get puedeRevisar(): boolean {
    return this.routineId !== 'nueva' && !!this.currentDay && this.exercises.length > 0;
  }

  revisarDia(reintento = false) {
    if (!this.puedeRevisar) return;

    this.hojaSugerencias = true;
    this.cargandoSugerencias = true;
    this.errorSugerencias = '';
    this.sugerencias = [];
    if (!reintento) { this.descartadas = 0; this.aceptadas = 0; }

    this.routineService.getSuggestions(this.routineId, this.activeDayId).subscribe({
      next: (lista) => {
        this.cargandoSugerencias = false;
        this.sugerencias = lista;
        if (reintento) { this.descartadas = 0; this.aceptadas = 0; }
      },
      error: (err) => {
        this.cargandoSugerencias = false;
        this.errorSugerencias = mensajeDeError(err, 'No se pudo revisar el día.');
      }
    });
  }

  cerrarSugerencias() {
    this.hojaSugerencias = false;
  }

  /**
   * Acepta una propuesta. Las alternativas sustituyen en el sitio del ejercicio
   * que mejoran, para no perder el orden del dia; el resto se anaden al final.
   */
  aceptarSugerencia(s: ExerciseSuggestion) {
    const [min, max] = s.targetReps.includes('-')
      ? s.targetReps.split('-').map(n => parseInt(n, 10))
      : [parseInt(s.targetReps, 10), parseInt(s.targetReps, 10)];

    const nuevo = {
      internal_id: Math.random().toString(36).substring(2, 9),
      exercise_name: s.exercise.name,
      image_url: s.exercise.imageUrl || '',
      target_sets: s.targetSets,
      target_reps_min: min || 8,
      target_reps_max: max || 12,
      rest_seconds: s.restSeconds ?? 90,
      superset_group_id: null,
      exercise_id: s.exercise.id
    };

    if (s.kind === 'alternativa' && s.replacesExerciseId) {
      const i = this.exercises.findIndex(e => e.exercise_id === s.replacesExerciseId);
      if (i !== -1) {
        const copia = [...this.exercises];
        copia[i] = { ...nuevo, superset_group_id: copia[i].superset_group_id ?? null };
        this.exercises = copia;
        this.aceptadas++;
        this.quitarDeLaLista(s);
        return;
      }
    }

    this.exercises = [...this.exercises, nuevo];
    this.aceptadas++;
    this.quitarDeLaLista(s);
  }

  descartarSugerencia(s: ExerciseSuggestion) {
    this.descartadas++;
    this.quitarDeLaLista(s);
  }

  private quitarDeLaLista(s: ExerciseSuggestion) {
    this.sugerencias = this.sugerencias.filter(x => x !== s);

    // Si ya no queda nada y todo se acepto, la hoja no tiene mas que decir:
    // los ejercicios estan detras, en la lista, y es donde hay que mirar.
    if (this.sugerencias.length === 0 && this.descartadas === 0) {
      this.hojaSugerencias = false;
    }
  }

  /** Resumen honesto de lo que ha pasado en esta revision. */
  get resumenRevision(): string {
    if (this.aceptadas > 0 && this.descartadas > 0) {
      return `Has añadido ${this.aceptadas} y descartado ${this.descartadas}.`;
    }
    return this.descartadas === 1
      ? 'Has descartado la propuesta.'
      : `Has descartado las ${this.descartadas} propuestas.`;
  }

  /** Etiqueta corta del tipo de hueco, para la esquina de la tarjeta. */
  etiquetaSugerencia(s: ExerciseSuggestion): string {
    switch (s.kind) {
      case 'patron': return 'Falta un patrón';
      case 'hueco': return 'Músculo sin tocar';
      case 'alternativa': return 'Mejor alternativa';
      default: return 'Sugerencia';
    }
  }

  @ViewChild('selector') selector!: ExerciseSelectorComponent;

  getAddedExerciseIds(): string[] {
    return this.exercises.map(e => e.exercise_id);
  }

  // Add Exercise
  openSelector() {
    this.selector.handleOpen();
  }

  onExercisesSelected(newExercises: any[]) {
    const existingExerciseIds = new Set(this.exercises.map(e => e.exercise_id));
    const filteredExercises = newExercises.filter(ex => !existingExerciseIds.has(ex.id));

    const mapped = filteredExercises.map(ex => ({
      internal_id: Math.random().toString(36).substring(2, 9),
      exercise_name: ex.name,
      image_url: ex.image_url || '',
      target_sets: 3,
      target_reps_min: 8,
      target_reps_max: 12,
      rest_seconds: 90,
      superset_group_id: null,
      exercise_id: ex.id
    }));
    this.exercises = [...this.exercises, ...mapped];
  }

  saveRoutine() {
    if (this.isSaving) return;

    this.saveError = '';
    this.isSaving = true;

    const routineDays: RoutineDay[] = this.days.map((d, dayIdx) => ({
      name: d.label,
      dayOrder: dayIdx + 1,
      exercises: d.exercises.map((ex, exIdx) => ({
        exercise: { id: ex.exercise_id, name: ex.exercise_name },
        exerciseOrder: exIdx,
        targetSets: ex.target_sets,
        targetReps: `${ex.target_reps_min}-${ex.target_reps_max}`,
        // Estos dos se perdían en cada guardado: el backend no los recibía.
        restSeconds: ex.rest_seconds ?? 90,
        supersetGroupId: ex.superset_group_id ?? null
      }))
    }));

    const routine: Routine = {
      title: this.routineName,
      name: this.routineName,
      description: 'Personalizada',
      isActive: true,
      days: routineDays
    };

    const esNueva = this.routineId === 'nueva';
    const request = esNueva
      ? this.routineService.createRoutine(routine)
      : this.routineService.updateRoutine(this.routineId, routine);

    request.subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/rutinas']);
      },
      error: (err) => {
        this.isSaving = false;
        this.saveError = mensajeDeError(err, 'No se pudo guardar la rutina.');
      }
    });
  }

  isLoading = false;
  showDeleteModal = false;
  showUnsavedModal = false;

  goBack() {
    this.showUnsavedModal = true;
  }

  /**
   * Cierra el selector de dias.
   *
   * Antes esto navegaba a /rutinas, asi que tocar fuera de la hoja te sacaba del
   * editor entero y al volver se recargaba todo. Cancelar sin cambios no debe
   * costar nada.
   *
   * Unico matiz: en una rutina nueva el selector es el primer paso y todavia no
   * hay nada detras, asi que cerrarlo si equivale a desistir.
   */
  cancelCreation() {
    this.showDaySelector = false;

    if (this.routineId === 'nueva' && !this.days.length) {
      this.router.navigate(['/rutinas']);
    }
  }

  confirmDiscard() {
    this.showUnsavedModal = false;
    this.router.navigate(['/rutinas']);
  }

  startWorkout() {
    if (this.activeDayId) {
      this.router.navigate(['/workout', this.activeDayId]);
    }
  }

  deleteRoutine() {
    this.showDeleteModal = true;
  }

  confirmDelete() {
    this.isLoading = true;
    this.deleteError = '';
    this.showDeleteModal = false;
    this.routineService.deleteRoutine(this.routineId).subscribe({
      next: () => {
        this.router.navigate(['/rutinas']);
      },
      error: (err) => {
        this.isLoading = false;
        this.deleteError = mensajeDeError(err, 'No se pudo eliminar la rutina.');
      }
    });
  }
}
