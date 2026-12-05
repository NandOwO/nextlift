import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';
import { LucideSearch, LucideX, LucidePlus, LucideDumbbell } from '@lucide/angular';
import { ExerciseService } from '../../../../core/services/exercise.service';

@Component({
  selector: 'app-exercise-selector',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideSearch, LucideX, LucidePlus, LucideDumbbell],
  template: `
    <!-- Overlay & Sheet -->
    <div *ngIf="isOpen" class="fixed inset-0 z-[100] flex flex-col justify-end pointer-events-auto">
      <!-- Backdrop -->
      <div 
        @fade
        class="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        (click)="handleClose()"
      ></div>
      
      <!-- Sheet -->
      <div 
        @slideUp
        class="relative bg-canvas w-full h-[85vh] rounded-t-3xl flex flex-col overflow-hidden shadow-sheet"
      >
        <!-- Header -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-border-custom bg-surface/50">
          <h3 class="font-black text-xl text-white m-0">Seleccionar Ejercicio</h3>
          <button 
            (click)="handleClose()"
            class="p-2 bg-canvas/80 rounded-full hover:bg-accent hover:text-on-accent transition-colors border-0 cursor-pointer"
          >
            <svg lucideX class="w-5 h-5"></svg>
          </button>
        </div>

        <!-- Search & Filters -->
        <div class="p-4 border-b border-border-custom bg-surface/30 space-y-4 shrink-0">
          <div class="relative">
            <svg lucideSearch class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-subtle"></svg>
            <input
              type="text"
              [(ngModel)]="query"
              (ngModelChange)="filterResults()"
              placeholder="Buscar ejercicio..."
              class="w-full bg-surface border border-border-custom rounded-full pl-10 pr-4 py-3 text-sm text-white focus:outline-none focus:border-accent/50 transition-colors"
            />
          </div>
          
          <div class="grid grid-cols-2 gap-2">
            <select 
              [(ngModel)]="filterMuscle"
              (ngModelChange)="filterResults()"
              class="bg-surface border border-border-custom text-muted text-xs font-bold rounded-lg p-2 focus:border-accent focus:outline-none appearance-none"
            >
              <option value="">Cualquier Músculo</option>
              <option *ngFor="let k of bodyPartKeys" [value]="k">{{ bodyPartMap[k] }}</option>
            </select>

            <select 
              [(ngModel)]="filterEquipment"
              (ngModelChange)="filterResults()"
              class="bg-surface border border-border-custom text-muted text-xs font-bold rounded-lg p-2 focus:border-accent focus:outline-none appearance-none"
            >
              <option value="">Equipo (Todos)</option>
              <option *ngFor="let k of equipmentKeys" [value]="k">{{ equipmentMap[k] }}</option>
            </select>
          </div>
        </div>

        <!-- Results List -->
        <div class="flex-1 overflow-y-auto p-4 pb-24">
          <!-- Cargando: esqueletos con la misma forma que las tarjetas reales -->
          <div *ngIf="loading" class="grid grid-cols-2 md:grid-cols-3 gap-3" aria-busy="true" aria-live="polite">
            <div *ngFor="let s of [1,2,3,4,5,6]" class="bg-surface rounded-2xl border-2 border-border-custom overflow-hidden">
              <div class="w-full aspect-square bg-white/5 animate-pulse"></div>
              <div class="p-3 border-t border-border-custom">
                <div class="h-3 w-3/4 rounded bg-white/10 animate-pulse mb-2"></div>
                <div class="h-2 w-1/2 rounded bg-white/5 animate-pulse"></div>
              </div>
            </div>
          </div>

          <!-- Error de red: mensaje accionable, no una lista vacia silenciosa -->
          <div *ngIf="!loading && error" class="flex flex-col items-center justify-center py-20 text-center gap-4" role="alert">
            <p class="text-muted m-0 max-w-xs">{{ error }}</p>
            <button
              (click)="reintentar()"
              class="px-6 py-3 bg-accent/20 text-accent font-bold rounded-xl hover:bg-accent/30 transition-colors border-0 cursor-pointer"
            >
              Reintentar
            </button>
          </div>

          <div *ngIf="!loading && !error && results.length > 0" class="grid grid-cols-2 md:grid-cols-3 gap-3">
            <button
              *ngFor="let ex of results"
              (click)="!alreadyAddedIds.includes(ex.id) && handleToggle(ex)"
              class="relative flex flex-col text-left bg-surface rounded-2xl transition-all overflow-hidden border-2 cursor-pointer p-0"
              [ngClass]="{
                'opacity-50 cursor-not-allowed border-border-custom grayscale': alreadyAddedIds.includes(ex.id),
                'border-accent shadow-accent active:scale-[0.98]': isSelected(ex),
                'border-border-custom hover:border-text-primary/30 active:scale-[0.98]': !alreadyAddedIds.includes(ex.id) && !isSelected(ex)
              }"
            >
              <!-- Checkmark Overlay -->
              <div class="absolute top-2 right-2 z-20">
                <div *ngIf="alreadyAddedIds.includes(ex.id)" class="px-2 h-6 rounded-full bg-surface border border-border-custom flex items-center justify-center text-subtle shadow-md">
                  <span class="text-2xs font-bold uppercase">Agregado</span>
                </div>
                <div *ngIf="!alreadyAddedIds.includes(ex.id) && isSelected(ex)" class="w-6 h-6 rounded-full bg-accent flex items-center justify-center text-on-accent shadow-md">
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
                </div>
                <div *ngIf="!alreadyAddedIds.includes(ex.id) && !isSelected(ex)" class="w-6 h-6 rounded-full border-2 border-border-custom bg-black/40 backdrop-blur-sm"></div>
              </div>

              <!-- Image Container -->
              <div class="w-full aspect-square bg-white relative flex items-center justify-center">
                <img *ngIf="ex.image_url" [src]="ex.image_url" [alt]="ex.name" class="object-contain w-full h-full p-2 mix-blend-multiply" />
                <svg *ngIf="!ex.image_url" lucideDumbbell class="w-12 h-12 text-black/10"></svg>
              </div>

              <!-- Content -->
              <div class="p-3 flex flex-col flex-1 w-full bg-surface border-t border-border-custom">
                <div class="font-bold text-white text-sm capitalize line-clamp-2 leading-tight mb-2">
                  {{ ex.name_es || ex.name }}
                </div>
                <div class="mt-auto flex flex-wrap gap-1.5">
                  <span class="bg-surface/10 text-muted px-2 py-0.5 rounded text-2xs font-bold uppercase tracking-wider">
                    {{ bodyPartMap[ex.body_part] || 'General' }}
                  </span>
                  <span *ngIf="ex.equipment" class="bg-success/10 text-success px-2 py-0.5 rounded text-2xs font-bold uppercase tracking-wider">
                    {{ equipmentMap[ex.equipment] || ex.equipment }}
                  </span>
                </div>
              </div>
            </button>
          </div>

          <div *ngIf="!loading && !error && results.length === 0" class="flex flex-col items-center justify-center py-20 text-center">
            <p class="text-subtle mb-4 font-medium">No se encontraron resultados para "{{ query }}"</p>
            <button
              *ngIf="query.trim().length > 0"
              (click)="onCustomCreate.emit(query); handleClose()"
              class="flex items-center gap-2 px-6 py-3 bg-accent/20 text-accent font-bold rounded-xl hover:bg-accent/30 transition-colors border-0 cursor-pointer"
            >
              <svg lucidePlus class="w-5 h-5"></svg>
              Crear "{{ query }}" personalizado
            </button>
          </div>
        </div>

        <!-- Sticky Bottom Bar -->
        <div class="absolute bottom-0 left-0 right-0 p-4 bg-canvas/80 backdrop-blur-md border-t border-border-custom">
          <button
            (click)="handleConfirm()"
            [disabled]="selectedExs.length === 0"
            class="w-full py-4 bg-accent text-on-accent font-black rounded-2xl flex items-center justify-center gap-2 shadow-accent-lg hover:bg-accent/90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 disabled:hover:bg-accent disabled:shadow-none border-0 cursor-pointer"
          >
            {{ singleSelect ? 'Reemplazar ejercicio' : 'Agregar ejercicios (' + selectedExs.length + ')' }}
          </button>
        </div>
      </div>
    </div>
  `,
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
export class ExerciseSelectorComponent implements OnInit {
  @Input() alreadyAddedIds: string[] = [];
  @Input() singleSelect: boolean = false;
  @Output() onSelect = new EventEmitter<any[]>();
  @Output() onCustomCreate = new EventEmitter<string>();
  @Output() close = new EventEmitter<void>();

  isOpen = false;
  loading = false;
  error = '';
  query = '';
  filterMuscle = '';
  filterEquipment = '';
  
  selectedExs: any[] = [];
  results: any[] = [];

  // Mocks
  // Fetched exercises
  allExercises: any[] = [];

  bodyPartMap: Record<string, string> = {
    'chest': 'Pecho', 'back': 'Espalda', 'upper legs': 'Piernas (Sup)',
    'lower legs': 'Pantorrillas', 'shoulders': 'Hombros', 'waist': 'Core',
    'cardio': 'Cardio', 'upper arms': 'Bíceps/Tríceps', 'lower arms': 'Antebrazos', 'neck': 'Cuello'
  };
  bodyPartKeys = Object.keys(this.bodyPartMap);

  equipmentMap: Record<string, string> = {
    'barbell': 'Barra', 'dumbbell': 'Mancuernas', 'body weight': 'Peso corporal',
    'cable': 'Cable', 'kettlebell': 'Kettlebell', 'resistance band': 'Banda',
    'smith machine': 'Máquina Smith', 'ez barbell': 'Barra EZ', 'medicine ball': 'Balón Medicinal'
  };
  equipmentKeys = Object.keys(this.equipmentMap);

  constructor(private exerciseService: ExerciseService) {}

  ngOnInit() {
    // El catalogo NO se carga aqui a proposito: este componente esta montado
    // en el editor de rutinas y en el entrenamiento activo, y pedir ~1.300
    // ejercicios en cada montaje era la peticion mas cara de la app. Se carga
    // la primera vez que el usuario abre el selector.
  }

  handleOpen() {
    this.isOpen = true;
    this.query = '';
    this.filterMuscle = '';
    this.filterEquipment = '';
    this.selectedExs = [];
    this.cargarCatalogo();
  }

  /** Descarga el catalogo la primera vez. El servicio cachea la respuesta. */
  private cargarCatalogo() {
    if (this.allExercises.length > 0) {
      this.filterResults();
      return;
    }

    this.loading = true;
    this.error = '';
    this.exerciseService.getAllExercises().subscribe({
      next: (data) => {
        this.allExercises = data.map(ex => ({
          id: ex.id,
          name: ex.name,
          name_es: ex.name,
          // bodyPart y no targetMuscle: bodyPartMap tiene claves como "chest" o
          // "upper legs", mientras que targetMuscle trae "pectorals" o "quads".
          // Por eso el desplegable de músculo no encontraba nunca nada.
          body_part: ex.bodyPart || '',
          equipment: ex.equipment || '',
          image_url: ex.imageUrl
        }));
        this.loading = false;
        // Se vuelve a filtrar por si quien abrio el selector ya fijo un filtro
        // (el entrenamiento activo lo hace para sugerir el mismo grupo muscular).
        this.filterResults();
      },
      error: () => {
        this.loading = false;
        this.error = 'No se pudieron cargar los ejercicios. Revisa tu conexión.';
      }
    });
  }

  handleClose() {
    this.isOpen = false;
    this.selectedExs = [];
  }

  reintentar() {
    this.cargarCatalogo();
  }

  filterResults() {
    this.results = this.allExercises.filter(ex => {
      const matchQuery = ex.name_es.toLowerCase().includes(this.query.toLowerCase()) || ex.name.toLowerCase().includes(this.query.toLowerCase());
      const matchMuscle = this.filterMuscle ? ex.body_part === this.filterMuscle : true;
      const matchEquipment = this.filterEquipment ? ex.equipment === this.filterEquipment : true;
      return matchQuery && matchMuscle && matchEquipment;
    });
  }

  handleToggle(ex: any) {
    if (this.singleSelect) {
      this.selectedExs = [ex];
      return;
    }
    const idx = this.selectedExs.findIndex(s => s.id === ex.id);
    if (idx > -1) {
      this.selectedExs.splice(idx, 1);
    } else {
      this.selectedExs.push(ex);
    }
  }

  isSelected(ex: any) {
    return this.selectedExs.some(s => s.id === ex.id);
  }

  handleConfirm() {
    if (this.selectedExs.length > 0) {
      this.onSelect.emit(this.selectedExs);
      this.handleClose();
    }
  }
}
