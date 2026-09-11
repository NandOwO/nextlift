import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { opcionesBarra, opcionesLinea, serieBarra, serieLinea } from '../../../../core/charts/chart-theme';
import { LucideDumbbell } from '@lucide/angular';
import { WorkoutService } from '../../../../core/services/workout.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-history-progress',
  standalone: true,
  imports: [CommonModule, FormsModule, BaseChartDirective, LucideDumbbell],
  template: `
    <div class="space-y-6">
      
      <!-- Weekly Volume Tracker -->
      <div class="bg-surface border border-border-custom rounded-3xl p-5">
        <h3 class="text-sm font-bold text-white mb-6 uppercase tracking-wider">Volumen Semanal (kg)</h3>
        <div class="h-48 w-full">
          <canvas baseChart
            [data]="barChartData"
            [options]="barChartOptions"
            [type]="'bar'">
          </canvas>
        </div>
      </div>

      <!-- Body Heatmap (Simulated text/badge grid for now) -->
      <div class="bg-surface border border-border-custom rounded-3xl p-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-sm font-bold text-white uppercase tracking-wider m-0">Frecuencia Muscular</h3>
          <span class="text-2xs text-subtle uppercase tracking-widest">Últimos 14 días</span>
        </div>
        
        <div class="grid grid-cols-2 md:grid-cols-3 gap-2">
          <div *ngFor="let m of muscles" class="bg-canvas border border-border-custom rounded-xl p-3 flex flex-col justify-between" [style.border-color]="m.color">
            <span class="text-xs font-bold text-white mb-2">{{ m.name }}</span>
            <div class="flex items-end justify-between">
              <span class="text-xs text-muted">{{ m.sessions }} sesiones</span>
              <div class="w-3 h-3 rounded-full" [style.background-color]="m.color"></div>
            </div>
          </div>
        </div>
      </div>

      <hr class="border-border-custom" />

      <!-- 1RM Progression -->
      <div class="space-y-6">
        <div class="bg-surface border border-border-custom rounded-3xl p-5">
          <label class="block text-sm font-bold text-muted mb-2 uppercase tracking-wider">
            Seleccionar Ejercicio (1RM)
          </label>
          <div class="relative">
            <select
              [(ngModel)]="selectedExercise"
              class="w-full bg-canvas border border-border-custom rounded-xl px-4 py-3 text-white font-bold appearance-none focus:outline-none focus:border-accent"
            >
              <option value="press_banca">Press de Banca</option>
              <option value="sentadilla">Sentadilla</option>
              <option value="peso_muerto">Peso Muerto</option>
            </select>
            <div class="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
              <svg lucideDumbbell class="w-5 h-5 text-subtle"></svg>
            </div>
          </div>
        </div>

        <div class="bg-surface border border-border-custom rounded-3xl p-5">
          <h3 class="text-sm font-bold text-white mb-6 uppercase tracking-wider">Evolución 1RM Estimado</h3>
          <div class="h-64 w-full">
            <canvas baseChart
              [data]="areaChartData"
              [options]="areaChartOptions"
              [type]="'line'">
            </canvas>
          </div>
        </div>
      </div>

    </div>
  `
})
export class HistoryProgress {
  selectedExercise = 'press_banca';
  loading = true;

  muscles: any[] = [];
  sessions: any[] = [];

  /*
   * Las opciones salen del tema comun. Antes cada grafica traia sus propios
   * hexadecimales, asi que la rejilla era '#333' pasara lo que pasara con el
   * tema, y en modo claro no se veia.
   */
  barChartData: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  barChartOptions = opcionesBarra('kg') as ChartOptions<'bar'>;

  areaChartData: ChartConfiguration<'line'>['data'] = { labels: [], datasets: [] };
  areaChartOptions = opcionesLinea('kg') as ChartOptions<'line'>;

  constructor(
    private workoutService: WorkoutService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    const user = this.authService.getCurrentUserValue();
    if (user?.id) {
      this.workoutService.getUserSessions().subscribe({
        next: (data: any[]) => {
          this.sessions = data;
          this.calculateVolumeChart();
          this.calculateMuscleFrequency();
          this.calculate1RMChart();
          this.loading = false;
        },
        error: (err: any) => {
          console.error('Error fetching sessions', err);
          this.loading = false;
        }
      });
    }
  }

  onExerciseChange() {
    this.calculate1RMChart();
  }

  private calculateVolumeChart() {
    const last7Days = Array.from({length: 7}, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d;
    });

    const volumes = last7Days.map(date => {
      const daySessions = this.sessions.filter(s => {
        if (!s.startTime) return false;
        const sDate = new Date(s.startTime);
        return sDate.toDateString() === date.toDateString();
      });

      return daySessions.reduce((total, s) => {
        const sessionVol = (s.setLogs || []).reduce((vol: number, set: any) => vol + (set.weightKg * set.reps), 0);
        return total + sessionVol;
      }, 0);
    });

    this.barChartData = {
      labels: last7Days.map(d => d.toLocaleDateString('es-ES', { weekday: 'short' })),
      datasets: [{ label: 'Volumen', ...serieBarra(volumes) }]
    };
  }

  private calculateMuscleFrequency() {
    const last14Days = new Date();
    last14Days.setDate(last14Days.getDate() - 14);

    const recentSessions = this.sessions.filter(s => s.startTime && new Date(s.startTime) >= last14Days);
    
    const muscleCounts: Record<string, number> = {};
    recentSessions.forEach(s => {
      (s.setLogs || []).forEach((set: any) => {
        // En una app real, traeríamos el targetMuscle de la tabla exercise. Por ahora mapeamos por ejercicio.
        const name = set.exerciseName || '';
        const muscle = this.guessMuscle(name);
        if (muscle) {
          muscleCounts[muscle] = (muscleCounts[muscle] || 0) + 1;
        }
      });
    });

    const colors = ['#FF5028', '#F4B740', '#4A90D9', '#4ABF8A', '#9B51E0', '#FF3366'];
    this.muscles = Object.keys(muscleCounts).map((key, i) => ({
      name: key,
      sessions: muscleCounts[key],
      color: colors[i % colors.length]
    })).sort((a, b) => b.sessions - a.sessions).slice(0, 6);
  }

  private guessMuscle(exerciseName: string): string {
    const lower = exerciseName.toLowerCase();
    if (lower.includes('press') || lower.includes('pecho')) return 'Pecho';
    if (lower.includes('remo') || lower.includes('dominadas') || lower.includes('espalda')) return 'Espalda';
    if (lower.includes('sentadilla') || lower.includes('extensión') || lower.includes('prensa')) return 'Cuádriceps';
    if (lower.includes('peso muerto') || lower.includes('curl femoral')) return 'Isquios';
    if (lower.includes('hombro') || lower.includes('militar') || lower.includes('lateral')) return 'Hombros';
    if (lower.includes('curl') || lower.includes('bíceps') || lower.includes('biceps')) return 'Bíceps';
    if (lower.includes('tríceps') || lower.includes('triceps')) return 'Tríceps';
    return 'Otros';
  }

  private calculate1RMChart() {
    // Collect 1RM estimates for the selected exercise over time
    const history: {date: Date, rm: number}[] = [];

    this.sessions.forEach(s => {
      if (!s.startTime) return;
      
      const setsForExercise = (s.setLogs || []).filter((set: any) => {
        const name = (set.exerciseName || '').toLowerCase();
        return name.includes(this.selectedExercise.replace('_', ' ').toLowerCase());
      });

      if (setsForExercise.length > 0) {
        // Calculate 1RM for each set and take the max for the day
        // Formula: Weight * (1 + Reps / 30)
        let max1RM = 0;
        setsForExercise.forEach((set: any) => {
          const rm = set.weightKg * (1 + set.reps / 30);
          if (rm > max1RM) max1RM = rm;
        });

        history.push({ date: new Date(s.startTime), rm: max1RM });
      }
    });

    history.sort((a, b) => a.date.getTime() - b.date.getTime());

    if (history.length === 0) {
      this.areaChartData = { labels: ['Sin datos'], datasets: [{ data: [0] }] };
      return;
    }

    this.areaChartData = {
      labels: history.map(h => h.date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })),
      datasets: [{
        label: '1RM estimado (kg)',
        ...serieLinea(
          history.map(h => Math.round(h.rm * 10) / 10),
          document.createElement('canvas').getContext('2d'),
          180)
      }]
    };
  }
}
