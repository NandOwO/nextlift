import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { Router } from '@angular/router';
import { LucidePlay } from '@lucide/angular';
import { RoutineService } from '../../../../core/services/routine.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { mensajeDeError } from '../../../../core/interceptors/auth.interceptor';

@Component({
  selector: 'app-express-session',
  standalone: true,
  imports: [CommonModule, LucidePlay],
  templateUrl: './express-session.html',
  animations: [
    trigger('fade', [
      transition(':enter', [
        style({ opacity: 0 }),
        animate('0.2s', style({ opacity: 1 }))
      ]),
      transition(':leave', [
        animate('0.2s', style({ opacity: 0 }))
      ])
    ]),
    trigger('slideUp', [
      transition(':enter', [
        style({ transform: 'translateY(100%)' }),
        animate('0.3s cubic-bezier(0.175, 0.885, 0.32, 1.2)', style({ transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('0.2s cubic-bezier(0.4, 0.0, 0.2, 1)', style({ transform: 'translateY(100%)' }))
      ])
    ])
  ]
})
export class ExpressSessionComponent {
  isOpen = false;
  isGenerating = false;
  selectedZone = 'Full Body';
  selectedDuration = 45;

  muscleGroups = ['Full Body', 'Torso', 'Pierna', 'Pecho', 'Espalda', 'Hombros', 'Brazos'];
  durations = [
    { label: '20 min', value: 20 },
    { label: '30 min', value: 30 },
    { label: '45 min', value: 45 },
    { label: '60 min', value: 60 }
  ];

  constructor(
    private router: Router,
    private routineService: RoutineService,
    private notificaciones: NotificationService
  ) {}

  /**
   * Cuantos ejercicios van a caber, aproximadamente.
   *
   * Es la misma cuenta que hace el servidor, incluido el ritmo: con poco tiempo
   * se acortan los descansos y se baja una serie, porque nadie descansa tres
   * minutos cuando tiene media hora. Se ensena antes de generar porque "30
   * minutos" no dice nada hasta que se traduce a ejercicios.
   */
  get ejerciciosEstimados(): number {
    const m = this.selectedDuration;
    const seriesBasico   = m <= 30 ? 3 : 4;
    const descansoBasico = m <= 30 ? 120 : (m <= 45 ? 150 : 180);
    const descansoAccesorio = m <= 30 ? 60 : (m <= 45 ? 75 : 90);

    const presupuesto = m * 60 * 0.85;
    const basico = seriesBasico * (40 + descansoBasico);
    const accesorio = 3 * (40 + descansoAccesorio);

    let quedan = presupuesto;
    let n = 0;
    // Los dos primeros se prescriben pesados; el resto, como accesorio.
    while (n < 8) {
      const coste = n < 2 ? basico : accesorio;
      if (quedan - coste < 0) break;
      quedan -= coste;
      n++;
    }
    return Math.max(2, n);
  }

  handleGenerate() {
    this.isGenerating = true;

    this.routineService.generateExpressRoutine(this.selectedZone, this.selectedDuration).subscribe({
      next: (res) => {
        this.isGenerating = false;
        this.isOpen = false;
        // Era '/entrenar', que no existe como ruta: el express terminaba en un
        // 404 despues de haber creado la sesion.
        this.router.navigate(['/workout', res.routineDayId]);
      },
      error: (err) => {
        this.isGenerating = false;
        this.notificaciones.error(
          mensajeDeError(err, 'No se pudo preparar la sesión express.'));
      }
    });
  }
}
