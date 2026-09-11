import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LucideSparkles, LucideArrowRight } from '@lucide/angular';

export interface Recommendation {
  routineName: string;
  routineType: string;
  days: string[];
  message: string;
}

@Component({
  selector: 'app-recommendation-card',
  standalone: true,
  imports: [CommonModule, LucideSparkles, LucideArrowRight],
  template: `
    <div class="bg-gradient-to-br from-accent/20 to-surface border border-accent/20 rounded-3xl p-6 relative overflow-hidden">
      <!-- Decorative background element -->
      <div class="absolute -top-10 -right-10 w-32 h-32 bg-accent/20 rounded-full blur-3xl"></div>
      
      <div class="relative z-10">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 bg-accent/20 rounded-full flex items-center justify-center">
            <svg lucideSparkles class="w-5 h-5 text-accent"></svg>
          </div>
          <div>
            <h2 class="text-xl font-black text-white leading-tight mt-0 mb-0">Plan Sugerido</h2>
            <p class="text-muted text-xs font-bold uppercase tracking-widest mt-0 mb-0">{{ recommendation.routineName }}</p>
          </div>
        </div>
        
        <p class="text-ink text-sm mb-6 leading-relaxed mt-0">
          {{ recommendation.message }}
        </p>

        <div class="flex flex-wrap gap-2 mb-6">
          <span *ngFor="let day of recommendation.days" class="bg-surface/50 border border-border-custom px-3 py-1 rounded-lg text-xs font-bold text-white">
            {{ day }}
          </span>
        </div>

        <button 
          (click)="handleStart()"
          [disabled]="isPending"
          class="w-full flex items-center justify-center gap-2 py-3.5 bg-accent text-white font-black rounded-2xl shadow-accent hover:scale-[1.02] transition-transform active:scale-95 disabled:opacity-70 disabled:hover:scale-100 border-0 cursor-pointer"
        >
          {{ isPending ? 'Creando...' : 'Empezar con esta rutina' }}
          <svg *ngIf="!isPending" lucide-icon name="arrow-right" class="w-4 h-4"></svg>
        </button>
      </div>
    </div>
  `
})
export class RecommendationCardComponent {
  @Input() recommendation!: Recommendation;
  isPending = false;

  constructor(private router: Router) {}

  handleStart() {
    this.isPending = true;
    // Simulate backend call
    setTimeout(() => {
      this.isPending = false;
      this.router.navigate(['/rutinas', 'new-123', 'editar']);
    }, 1500);
  }
}
