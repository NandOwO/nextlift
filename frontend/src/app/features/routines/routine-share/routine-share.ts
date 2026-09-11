import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { LucideShare2, LucideCopy, LucideArrowLeft, LucideCheckCircle2, LucideDumbbell, LucideDownload } from '@lucide/angular';
import { RoutineService } from '../../../core/services/routine.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-routine-share',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideShare2, LucideCopy, LucideArrowLeft, LucideCheckCircle2, LucideDumbbell, LucideDownload],
  template: `
    <div class="min-h-screen bg-canvas pb-24">
      <div class="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-border-custom px-4 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <a routerLink="/rutinas" class="p-2 bg-canvas rounded-full text-text-primary hover:text-white transition-colors">
            <svg lucideArrowLeft class="w-5 h-5"></svg>
          </a>
          <h1 class="text-lg font-black text-white m-0">Rutina Compartida</h1>
        </div>
      </div>

      <div *ngIf="isLoading" class="flex flex-col items-center justify-center py-20">
        <div class="w-12 h-12 border-4 border-surface border-t-accent rounded-full animate-spin mb-4"></div>
        <p class="text-white font-bold animate-pulse">Cargando rutina...</p>
      </div>

      <div *ngIf="!isLoading && error" class="flex flex-col items-center justify-center py-20 text-center px-4">
        <div class="w-16 h-16 bg-danger/10 text-danger rounded-full flex items-center justify-center mb-4">
          <svg lucideX class="w-8 h-8"></svg>
        </div>
        <h2 class="text-xl font-bold text-white mb-2">Error</h2>
        <p class="text-muted mb-6">{{ error }}</p>
        <a routerLink="/rutinas" class="px-6 py-3 bg-surface text-white rounded-xl hover:bg-surface/80">Volver a mis rutinas</a>
      </div>

      <div *ngIf="!isLoading && !error && routine" class="p-6 max-w-md mx-auto space-y-8">
        
        <div class="flex flex-col items-center text-center space-y-4">
          <div class="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center text-accent">
            <svg lucideShare2 class="w-10 h-10"></svg>
          </div>
          <div>
            <h2 class="text-2xl font-black text-white m-0">{{ routine.title }}</h2>
            <p class="text-muted mt-2">Compartida por la comunidad</p>
          </div>
        </div>

        <div *ngIf="routine.shareDescription" class="bg-surface border border-border-custom rounded-3xl p-6 space-y-4">
          <label class="block text-xs font-bold text-muted uppercase tracking-wider ml-2">Notas del creador</label>
          <p class="text-white text-sm m-0 bg-canvas p-4 rounded-xl">{{ routine.shareDescription }}</p>
        </div>

        <div class="space-y-4">
          <h3 class="text-sm font-bold text-white uppercase tracking-wider m-0">Ejercicios de la Rutina</h3>
          
          <div *ngFor="let day of routine.days" class="bg-surface border border-border-custom rounded-3xl p-5 mb-4">
            <h4 class="text-white text-lg font-bold mb-4">{{ day.name }}</h4>
            <div class="flex flex-col gap-3">
              <div *ngFor="let ex of day.exercises" class="flex items-center gap-3">
                <div class="w-12 h-12 bg-white rounded-xl p-1 shrink-0">
                  <img *ngIf="ex.exercise?.imageUrl" [src]="ex.exercise.imageUrl" [alt]="ex.exercise?.name || 'Ejercicio'" loading="lazy" class="w-full h-full object-contain" />
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-white font-bold text-sm truncate m-0">{{ ex.exercise?.name }}</p>
                  <p class="text-muted text-xs m-0 mt-0.5">{{ ex.targetSets }} series x {{ ex.targetReps }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Import Button -->
        <button 
          (click)="importRoutine()"
          [disabled]="isImporting"
          class="w-full mt-6 flex items-center justify-center gap-2 py-4 bg-accent text-white rounded-2xl font-bold cursor-pointer hover:bg-accent/90 transition-colors disabled:opacity-50"
        >
          <span *ngIf="isImporting" class="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
          <svg *ngIf="!isImporting" lucideDownload class="w-5 h-5"></svg>
          Importar a mi cuenta
        </button>

      </div>
    </div>
  `
})
export class RoutineShare implements OnInit {
  token = '';
  routine: any = null;
  isLoading = true;
  isImporting = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private routineService: RoutineService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.token = this.route.snapshot.paramMap.get('token') || '';
    if (!this.token) {
      this.error = 'Token inválido.';
      this.isLoading = false;
      return;
    }

    this.routineService.getSharedRoutine(this.token).subscribe({
      next: (res) => {
        this.routine = res;
        this.isLoading = false;
      },
      error: () => {
        this.error = 'La rutina no existe o el enlace ha expirado.';
        this.isLoading = false;
      }
    });
  }

  importRoutine() {
    if (!this.authService.getCurrentUserValue()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: `/share/${this.token}` } });
      return;
    }
    
    this.isImporting = true;
    this.routineService.importRoutine(this.token).subscribe({
      next: (imported) => {
        this.isImporting = false;
        this.router.navigate(['/rutinas']);
      },
      error: () => {
        this.error = 'Error al importar la rutina.';
        this.isImporting = false;
      }
    });
  }
}
