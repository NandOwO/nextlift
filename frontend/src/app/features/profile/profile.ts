import { Component, OnInit , inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { 
  LucideUser, LucideActivity, LucideFlame, LucideSettings, 
  LucideLogOut, LucideChevronDown, LucideChevronUp, LucideCamera,
  LucideRuler
} from '@lucide/angular';

import { BodyMetricsSheet } from './components/body-metrics-sheet/body-metrics-sheet';
import { TDEECalculator } from './components/tdee-calculator/tdee-calculator';
import { BodyFatCalculator } from './components/body-fat-calculator/body-fat-calculator';
import { ProgressPhotosGallery } from './components/progress-photos-gallery/progress-photos-gallery';
import { WorkoutService } from '../../core/services/workout.service';
import { ProgressService } from '../history/services/progress.service';
import { ProfileService, BodyMetricDto } from '../../core/services/profile.service';
import { UnitsService } from '../../core/services/units.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule, 
    LucideUser, LucideActivity, LucideFlame, LucideSettings, 
    LucideLogOut, LucideChevronDown, LucideChevronUp, LucideCamera, LucideRuler, BodyMetricsSheet, TDEECalculator, BodyFatCalculator, ProgressPhotosGallery
  ],
  templateUrl: './profile.html'
})
export class Profile implements OnInit {
  // User Data
  profileName = '';
  profileEmail = '';
  /*
   * Estos dos contadores estaban fijados a 0 y no se leian de ningun sitio: el
   * perfil decia "0 entrenamientos" en la misma sesion en la que el panel decia
   * "1 dia seguidos". Ahora salen de las mismas fuentes que el resto de la app.
   */
  totalWorkouts = 0;
  streak = 0;
  metricasCargadas = false;

  // Base Settings State
  weight = 0;
  height = 175; // Todo: fetch from profile details
  age = 25;
  sex = 'masculino';
  activityLevel = 'moderado';

  // Sheet States
  isBodyMetricsOpen = false;

  // Progress Photos
  photos: any[] = [];

  /** Historial de pesos, para la grafica de la hoja de datos corporales. */
  metricsHistory: BodyMetricDto[] = [];

  /** Historial de peso, de mas antiguo a mas reciente. Fuente unica: weight_logs. */
  pesos: { loggedDate: string; weight: number }[] = [];

  /** Kilos o libras. El selector de esta pantalla escribe aqui. */
  unidades = inject(UnitsService);

  /** Se muestra el esqueleto hasta que llega el perfil. */
  cargando = true;

  constructor(
    private router: Router,
    private profileService: ProfileService,
    private workoutService: WorkoutService,
    private progressService: ProgressService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    const user = this.authService.getCurrentUserValue();
    if (user) {
      this.profileEmail = user.email;
    }

    this.profileService.getMyProfile().subscribe({
      next: (profile) => {
        this.profileName = profile.fullName;
        this.cargando = false;
      },
      // Un esqueleto que no se apaga nunca es peor que datos incompletos.
      error: () => { this.cargando = false; }
    });

    this.loadMetrics();
    this.cargarResumen();
  }

  /** Entrenamientos completados y racha, de las mismas fuentes que panel y progreso. */
  private cargarResumen() {
    this.workoutService.getUserSessions().subscribe({
      next: (sesiones) => {
        this.totalWorkouts = sesiones.filter(s => s.isCompleted).length;
        this.metricasCargadas = true;
      },
      error: () => { this.metricasCargadas = true; }
    });

    const hoy = new Date();
    this.progressService.getCalendarDays(hoy.getMonth() + 1, hoy.getFullYear()).subscribe({
      next: (resumen) => { this.streak = resumen.currentStreak; }
    });
  }

  /**
   * Carga las dos mitades de "mi cuerpo", que ya no son la misma tabla.
   *
   * El peso vive en weight_logs y solo ahi; body_metrics se queda con la foto y
   * el porcentaje de grasa. Antes el peso estaba en las dos, cada una con sus
   * reglas, y lo que registrabas aqui no aparecia en Inicio.
   */
  loadMetrics() {
    this.progressService.getWeightLogs().subscribe({
      next: (logs) => {
        this.pesos = [...(logs ?? [])].sort(
          (a, b) => a.loggedDate.localeCompare(b.loggedDate));

        const ultimo = this.pesos[this.pesos.length - 1];
        if (ultimo) this.weight = ultimo.weight;

        this.montarFotos();
      },
      error: (err) => console.error('Error cargando pesos', err)
    });

    this.profileService.getMetricsHistory().subscribe({
      next: (metrics) => {
        this.metricsHistory = metrics ?? [];
        this.montarFotos();
      },
      error: (err) => console.error('Error cargando datos corporales', err)
    });
  }

  /**
   * Cada foto con el peso de ese dia.
   *
   * El peso ya no viaja dentro de la fila de la foto, asi que se busca en el
   * historial por fecha. Es lo que hace util una foto de progreso: verla al
   * lado del numero.
   */
  private montarFotos() {
    const porDia = new Map(this.pesos.map(p => [p.loggedDate, p.weight]));

    this.photos = this.metricsHistory
      .filter(m => !!m.photoUrl)
      .map((m, i) => {
        const dia = (m.recordedAt || '').slice(0, 10);
        return {
          id: m.id || String(i),
          url: m.photoUrl,
          taken_at: m.recordedAt,
          weight: porDia.get(dia) ?? null
        };
      });
  }

  onSaveBaseSettings(settings: any) {
    this.weight = settings.weight;
    this.height = settings.height;
    this.age = settings.age;
    this.sex = settings.sex;
    this.activityLevel = settings.activity;
  }

  onSaveMetric(data: { weight: number, date: string, file?: File }) {
    this.weight = data.weight;
    if (data.file) {
      this.profileService.uploadPhoto(data.file).subscribe({
        next: (res) => {
          this.profileService.addMetric({ weightKg: data.weight, photoUrl: res.url, recordedAt: data.date }).subscribe({
            next: () => {
              this.loadMetrics();
    this.cargarResumen();
              this.isBodyMetricsOpen = false;
            },
            error: (err) => console.error('Error saving metric with photo', err)
          });
        },
        error: (err) => console.error('Error uploading photo', err)
      });
    } else {
      this.profileService.addMetric({ weightKg: data.weight, recordedAt: data.date }).subscribe({
        next: () => {
          this.loadMetrics();
    this.cargarResumen();
          this.isBodyMetricsOpen = false;
        },
        error: (err) => console.error('Error saving metric', err)
      });
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}

