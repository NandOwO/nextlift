import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideGripVertical, LucideTrash2, LucideUnlink } from '@lucide/angular';

@Component({
  selector: 'app-exercise-item',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideGripVertical, LucideTrash2, LucideUnlink],
  template: `
    <div 
      class="relative bg-surface/50 border rounded-2xl p-4 flex flex-col gap-3 transition-colors"
      [ngClass]="{
        'border-accent bg-accent/10': isSelectedForSuperset,
        'cursor-pointer hover:border-accent/50': isSupersetMode,
        'hover:border-text-primary/20 border-border-custom': !isSupersetMode && !isSelectedForSuperset,
        'border-l-4 border-l-accent': exercise.superset_group_id
      }"
      (click)="onCardClick()"
    >
      <!-- Visual Link for Superset -->
      <div *ngIf="exercise.superset_group_id && isSupersetNext" class="absolute -bottom-3 left-4 w-1 h-3 bg-accent z-0"></div>
      
      <div class="flex items-center gap-3 relative z-10">
        <button 
          type="button" 
          class="touch-none text-faint hover:text-muted p-1 bg-transparent border-0 cursor-grab active:cursor-grabbing"
          [ngClass]="{'opacity-0 pointer-events-none': isSupersetMode}"
          cdkDragHandle
        >
          <svg lucideGripVertical class="w-5 h-5"></svg>
        </button>
        
        <div class="w-12 h-12 bg-border-custom rounded-lg overflow-hidden shrink-0">
          <img *ngIf="exercise.image_url" [src]="exercise.image_url" [alt]="exercise.exercise_name || 'Ejercicio'" loading="lazy" class="w-full h-full object-cover" />
        </div>
        
        <div class="flex-1 font-bold text-white text-lg leading-tight">
          {{ exercise.exercise_name }}
        </div>
        
        <button 
          *ngIf="!isSupersetMode && exercise.superset_group_id" 
          (click)="onUnlinkSuperset($event)" 
          class="text-accent/70 hover:text-accent p-2 rounded-full hover:bg-accent/10 transition-colors bg-transparent border-0 cursor-pointer" 
          title="Desenlazar superset"
        >
          <svg lucideUnlink class="w-4 h-4"></svg>
        </button>
        
        <button 
          *ngIf="!isSupersetMode" 
          (click)="onRemove($event)" 
          class="text-danger/50 hover:text-danger p-2 rounded-full hover:bg-danger/10 transition-colors bg-transparent border-0 cursor-pointer"
        >
          <svg lucideTrash2 class="w-4 h-4"></svg>
        </button>
      </div>
      
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div class="bg-canvas/50 p-2 rounded-xl border border-border-custom flex items-center justify-between">
          <span class="text-xs text-subtle font-bold uppercase">Series</span>
          <input 
            type="number" min="1" 
            [(ngModel)]="exercise.target_sets" 
            (ngModelChange)="onUpdate()"
            class="w-12 bg-transparent text-right font-bold text-white focus:outline-none border-0" 
          />
        </div>
        <div class="bg-canvas/50 p-2 rounded-xl border border-border-custom flex items-center justify-between">
          <span class="text-xs text-subtle font-bold uppercase">Reps Min</span>
          <input 
            type="number" min="1" 
            [(ngModel)]="exercise.target_reps_min" 
            (ngModelChange)="onUpdate()"
            class="w-12 bg-transparent text-right font-bold text-white focus:outline-none border-0" 
          />
        </div>
        <div class="bg-canvas/50 p-2 rounded-xl border border-border-custom flex items-center justify-between">
          <span class="text-xs text-subtle font-bold uppercase">Reps Max</span>
          <input 
            type="number" min="1" 
            [(ngModel)]="exercise.target_reps_max" 
            (ngModelChange)="onUpdate()"
            class="w-12 bg-transparent text-right font-bold text-white focus:outline-none border-0" 
          />
        </div>
        <div class="bg-canvas/50 p-2 rounded-xl border border-border-custom flex items-center justify-between">
          <span class="text-xs text-subtle font-bold uppercase">Descanso</span>
          <input 
            type="number" min="0" step="15" 
            [(ngModel)]="exercise.rest_seconds" 
            (ngModelChange)="onUpdate()"
            class="w-12 bg-transparent text-right font-bold text-white focus:outline-none border-0" 
          />
        </div>
      </div>
    </div>
  `
})
export class ExerciseItemComponent {
  @Input() exercise: any;
  @Input() isSupersetMode = false;
  @Input() isSelectedForSuperset = false;
  @Input() isSupersetNext = false;

  @Output() update = new EventEmitter<any>();
  @Output() remove = new EventEmitter<void>();
  @Output() toggleSuperset = new EventEmitter<void>();
  @Output() unlinkSuperset = new EventEmitter<void>();

  onCardClick() {
    if (this.isSupersetMode) {
      this.toggleSuperset.emit();
    }
  }

  onUpdate() {
    // Ensure numbers are numbers and not strings from input
    this.exercise.target_sets = Math.max(1, parseInt(this.exercise.target_sets) || 1);
    this.exercise.target_reps_min = Math.max(1, parseInt(this.exercise.target_reps_min) || 1);
    this.exercise.target_reps_max = Math.max(1, parseInt(this.exercise.target_reps_max) || 1);
    this.exercise.rest_seconds = Math.max(0, parseInt(this.exercise.rest_seconds) || 0);
    this.update.emit(this.exercise);
  }

  onRemove(event: Event) {
    event.stopPropagation();
    this.remove.emit();
  }

  onUnlinkSuperset(event: Event) {
    event.stopPropagation();
    this.unlinkSuperset.emit();
  }
}
