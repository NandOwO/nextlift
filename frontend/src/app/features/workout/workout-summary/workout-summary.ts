import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UnitsService } from '../../../core/services/units.service';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { trigger, transition, style, animate, keyframes } from '@angular/animations';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-workout-summary',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './workout-summary.html',
  animations: [
    trigger('scaleIn', [
      transition(':enter', [
        style({ transform: 'scale(0.5)', opacity: 0 }),
        animate('0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)', style({ transform: 'scale(1)', opacity: 1 }))
      ])
    ]),
    trigger('slideUpFade', [
      transition(':enter', [
        style({ transform: 'translateY(20px)', opacity: 0 }),
        animate('0.4s 0.3s ease-out', style({ transform: 'translateY(0)', opacity: 1 }))
      ])
    ])
  ]
})
export class WorkoutSummaryComponent implements OnInit {

  /** Kilos o libras: solo cambia lo que se pinta. */
  unidades = inject(UnitsService);

  sessionId: string = '';
  session: any = null;
  loading: boolean = true;
  
  durationStr: string = '0 min';
  totalVolume: number = 0;
  totalSets: number = 0;
  exercisesSummary: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit() {
    this.sessionId = this.route.snapshot.paramMap.get('sessionId') || '';
    if (!this.sessionId) {
      this.router.navigate(['/rutinas']);
      return;
    }

    this.loadSession();
  }

  loadSession() {
    this.http.get<any[]>(`${environment.apiUrl}/workouts/history`).subscribe({
      next: (history) => {
        this.session = history.find(s => s.id === this.sessionId);
        if (this.session) {
          this.calculateStats();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading session', err);
        this.router.navigate(['/rutinas']);
      }
    });
  }

  calculateStats() {
    // El backend envía instantes ISO-8601 con zona: Date los interpreta sin
    // ambigüedad y ya no hace falta adivinar el formato.
    const start = this.session.startTime ? new Date(this.session.startTime).getTime() : NaN;
    const end = this.session.endTime ? new Date(this.session.endTime).getTime() : NaN;

    const diffMins = Number.isNaN(start) || Number.isNaN(end)
      ? 0
      : Math.max(0, Math.round((end - start) / 60000));
    this.durationStr = `${diffMins} minutos`;

    const logs = this.session.setLogs || [];
    
    // Group logs by exercise ID to find best sets
    const exMap = new Map<string, any>();
    
    logs.forEach((log: any) => {
      // Exclude warmups from total volume maybe? User didn't ask, but standard is keep total volume.
      if (!log.isWarmup) {
         this.totalSets++;
         this.totalVolume += (log.weightKg * log.reps);
      }
      
      const exId = log.exerciseId;
      if (!exMap.has(exId)) {
         // Assuming we can find the exercise name from the routineDay. 
         // But logs only have exerciseId in DTO! 
         // Wait, the DTO has `exerciseId`. The session has `routineDay.exercises`.
         // Let's find it.
         let exName = 'Ejercicio';
         if (this.session.routineDay && this.session.routineDay.exercises) {
             const found = this.session.routineDay.exercises.find((re:any) => re.exercise.id === exId);
             if (found) exName = found.exercise.name;
         }
         exMap.set(exId, { name: exName, bestWeight: 0, totalReps: 0, sets: 0 });
      }
      
      const exStats = exMap.get(exId);
      exStats.sets++;
      exStats.totalReps += log.reps;
      if (log.weightKg > exStats.bestWeight) {
          exStats.bestWeight = log.weightKg;
      }
    });

    this.exercisesSummary = Array.from(exMap.values());
  }

  goHome() {
    this.router.navigate(['/dashboard']);
  }

  /**
   * Abre el historial en el dia de esta sesion. Antes este boton llamaba a
   * goHome() igual que el otro: decia "ver detalle" y llevaba al panel.
   */
  verEnHistorial() {
    const fecha = this.session?.startTime
      ? new Date(this.session.startTime).toISOString().slice(0, 10)
      : null;
    this.router.navigate(['/progreso'], fecha ? { queryParams: { dia: fecha } } : {});
  }
}
