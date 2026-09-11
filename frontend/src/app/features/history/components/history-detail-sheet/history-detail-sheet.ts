import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { LucideX, LucideClock, LucideDumbbell, LucideCalendar } from '@lucide/angular';

@Component({
  selector: 'app-history-detail-sheet',
  standalone: true,
  imports: [CommonModule, LucideX, LucideClock, LucideDumbbell, LucideCalendar],
  template: `
    <!-- Overlay -->
    <div 
      *ngIf="isOpen"
      @fade
      class="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
      (click)="close.emit()"
    ></div>

    <!-- Sheet -->
    <div 
      *ngIf="isOpen"
      @slideUp
      class="fixed inset-x-0 bottom-0 z-[70] bg-canvas border-t border-border-custom rounded-t-[32px] shadow-sheet flex flex-col max-h-[90vh]"
    >
      <div class="pt-4 pb-2 bg-surface/50 rounded-t-[32px] shrink-0 border-b border-border-custom">
        <!-- Drag Handle -->
        <div class="w-12 h-1.5 bg-border-custom rounded-full mx-auto mb-4"></div>
        <div class="flex items-center justify-between px-6 pb-2">
          <h3 class="font-bold text-white text-lg m-0">Resumen de Sesión</h3>
          <button 
            (click)="close.emit()"
            class="p-2 text-muted hover:text-white transition-colors bg-surface rounded-full border-0 cursor-pointer"
          >
            <svg lucideX class="w-5 h-5"></svg>
          </button>
        </div>
      </div>

      <div class="p-6 overflow-y-auto space-y-6" *ngIf="session">
        
        <!-- Header Info -->
        <div>
          <h2 class="text-2xl font-black text-white m-0 mb-2">{{ session.name }}</h2>
          <div class="flex flex-wrap items-center gap-4 text-xs font-bold text-muted uppercase tracking-wider">
            <div class="flex items-center gap-1.5">
              <svg lucideCalendar class="w-4 h-4 text-accent"></svg>
              <span>{{ session.date }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <svg lucideClock class="w-4 h-4 text-accent"></svg>
              <span>{{ session.duration }} min</span>
            </div>
            <div class="flex items-center gap-1.5">
              <svg lucideDumbbell class="w-4 h-4 text-accent"></svg>
              <span>{{ session.volume }} kg</span>
            </div>
          </div>
        </div>

        <hr class="border-border-custom" />

        <!-- Exercises List (Mocked) -->
        <div class="space-y-4">
          <h4 class="text-sm font-bold text-white uppercase tracking-wider m-0">Ejercicios Realizados</h4>
          
          <div *ngFor="let ex of session.exercises" class="bg-surface border border-border-custom rounded-2xl p-4">
            <h5 class="text-white font-bold text-base m-0 mb-3">{{ ex.name }}</h5>
            
            <div class="space-y-2">
              <div *ngFor="let set of ex.sets; let i = index" class="flex items-center justify-between bg-canvas/50 p-2 rounded-xl">
                <span class="text-xs font-bold text-subtle w-8">#{{ i + 1 }}</span>
                <span class="text-sm font-bold text-white flex-1 text-center">{{ set.reps }} reps</span>
                <span class="text-sm font-bold text-white flex-1 text-right">{{ set.weight }} kg</span>
              </div>
            </div>
          </div>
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
      transition(':leave', [animate('0.2s cubic-bezier(0.4, 0.0, 0.2, 1)', style({ transform: 'translateY(100%)' }))])
    ])
  ]
})
export class HistoryDetailSheet {
  @Input() isOpen = false;
  @Input() session: any = null;
  @Output() close = new EventEmitter<void>();
}
