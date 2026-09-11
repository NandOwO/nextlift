import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideDumbbell, LucideClock, LucideChevronRight } from '@lucide/angular';
import { HistoryDetailSheet } from '../history-detail-sheet/history-detail-sheet';
import { WorkoutService } from '../../../../core/services/workout.service';
import { AuthService } from '../../../../core/services/auth.service';
import { OnInit } from '@angular/core';

@Component({
  selector: 'app-history-list',
  standalone: true,
  imports: [CommonModule, LucideDumbbell, LucideClock, LucideChevronRight, HistoryDetailSheet],
  template: `
    <div class="space-y-4">
      <button
        *ngFor="let session of sessions"
        (click)="selectedSession = session"
        class="w-full bg-surface border border-border-custom p-5 rounded-3xl text-left hover:border-accent/50 transition-colors group flex items-center justify-between cursor-pointer"
      >
        <div>
          <h3 class="font-black text-white text-lg m-0">{{ session.name }}</h3>
          <p class="text-xs font-bold text-subtle uppercase tracking-widest mt-1 mb-0">{{ session.date }}</p>
          
          <div class="flex gap-4 mt-4 text-xs font-bold text-muted">
            <div class="flex items-center gap-1.5">
              <svg lucideClock class="w-3.5 h-3.5 text-accent"></svg>
              <span>{{ session.duration }} min</span>
            </div>
            <div class="flex items-center gap-1.5">
              <svg lucideDumbbell class="w-3.5 h-3.5 text-accent"></svg>
              <span>{{ session.volume }} kg vol</span>
            </div>
          </div>
        </div>
        
        <div class="w-10 h-10 rounded-full bg-canvas flex items-center justify-center group-hover:bg-accent/10 transition-colors shrink-0">
          <svg lucideChevronRight class="w-5 h-5 text-faint group-hover:text-accent transition-colors"></svg>
        </div>
      </button>

      <div class="flex justify-center pt-2">
        <button class="py-3 px-6 rounded-2xl bg-surface border border-border-custom text-white font-bold text-sm hover:border-accent/50 transition-colors cursor-pointer">
          Cargar más entrenamientos
        </button>
      </div>
    </div>

    <app-history-detail-sheet 
      [isOpen]="!!selectedSession" 
      [session]="selectedSession"
      (close)="selectedSession = null"
    ></app-history-detail-sheet>
  `
})
export class HistoryList implements OnInit {
  selectedSession: any = null;
  sessions: any[] = [];
  loading = true;

  constructor(
    private workoutService: WorkoutService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    const user = this.authService.getCurrentUserValue();
    if (user?.id) {
      this.workoutService.getUserSessions().subscribe({
        next: (data: any[]) => {
          this.sessions = data.map(session => ({
            id: session.id,
            name: session.routineDay?.name || 'Sesión',
            date: session.startTime ? new Date(session.startTime).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Fecha desconocida',
            duration: this.calculateDuration(session.startTime, session.endTime),
            volume: this.calculateVolume(session.setLogs),
            exercises: this.groupSetsByExercise(session.setLogs)
          }));
          this.loading = false;
        },
        error: (err: any) => {
          console.error('Failed to load history', err);
          this.loading = false;
        }
      });
    } else {
      this.loading = false;
    }
  }

  private calculateDuration(start?: string, end?: string): number {
    // Sin hora de fin no se inventa una duración: se devuelve 0 y la vista
    // decide qué mostrar. Antes devolvía 60 minutos falsos.
    if (!start || !end) return 0;
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return Math.round((e - s) / 60000);
  }

  private calculateVolume(sets?: any[]): number {
    if (!sets) return 0;
    return sets.reduce((total, set) => total + (set.weightKg * set.reps), 0);
  }

  private groupSetsByExercise(sets?: any[]): any[] {
    if (!sets) return [];
    const grouped: any = {};
    sets.forEach(set => {
      const name = set.exerciseName || 'Ejercicio';
      if (!grouped[name]) grouped[name] = { name, sets: [] };
      grouped[name].sets.push({ reps: set.reps, weight: set.weightKg });
    });
    return Object.values(grouped);
  }
}
