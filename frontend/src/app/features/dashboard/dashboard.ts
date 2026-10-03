import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { RouterModule, Router } from '@angular/router';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { RecommendationCardComponent, Recommendation } from './components/recommendation-card/recommendation-card';
import { ExpressSessionComponent } from './components/express-session/express-session';
import { ResumeSession } from './components/resume-session/resume-session';
import { InstallBanner } from '../../shared/components/install-banner/install-banner';
import { AuthService } from '../../core/services/auth.service';
import { RoutineService } from '../../core/services/routine.service';
import { ProfileService, ProfileDto } from '../../core/services/profile.service';
import { WorkoutService } from '../../core/services/workout.service';
import { ProgressService } from '../history/services/progress.service';
import { UnitsService } from '../../core/services/units.service';
import { AnalysisService } from '../../core/services/analysis.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    RecommendationCardComponent,
    ExpressSessionComponent,
    ResumeSession,
    InstallBanner
  ],
  templateUrl: './dashboard.html',
  styles: [`
    /*
     * La tira de la semana. Antes eran siete cuadrados grandes con borde, seis
     * de ellos vacios: se leia como un esqueleto de carga, no como tu progreso.
     * Ahora son barras bajas; las hechas en color, hoy marcado con un aro, y las
     * que faltan apenas insinuadas.
     */
    .dia {
      background: rgb(var(--surface));
      box-shadow: inset 0 0 0 1px rgb(var(--border-custom));
      animation: subir 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }
    .dia.entrenado {
      background: rgb(var(--accent));
      box-shadow: none;
    }
    .dia.hoy {
      background: rgb(var(--surface-alto));
      box-shadow: inset 0 0 0 1px rgb(var(--accent)),
                  0 0 0 3px rgb(var(--accent) / 0.12);
    }

    /* La racha late despacio; es lo unico de la cabecera que se mueve. */
    .brasa {
      box-shadow: 0 0 8px rgb(var(--accent));
      animation: respirar 2.8s ease-in-out infinite;
    }
    @keyframes respirar {
      0%, 100% { opacity: 1; }
      50%      { opacity: 0.45; }
    }

    @keyframes subir {
      from { opacity: 0; transform: scaleY(0.4); }
      to   { opacity: 1; transform: scaleY(1); }
    }

    @media (prefers-reduced-motion: reduce) {
      .dia, .brasa { animation: none; }
    }
  `],
  animations: [
    trigger('staggerList', [
      transition(':enter', [
        // 40 ms de separacion y 260 ms de recorrido, no 100 y 500.
        // Con seis bloques, el escalonado anterior sumaba medio segundo antes de
        // poder leer lo que vienes a mirar: "que toca hoy". La animacion debe
        // acompanar a la pantalla, no hacerla esperar.
        query('.stagger-item', [
          style({ opacity: 0, transform: 'translateY(8px)' }),
          stagger('40ms', [
            animate('260ms cubic-bezier(0.22, 1, 0.36, 1)', style({ opacity: 1, transform: 'translateY(0)' }))
          ])
        ], { optional: true })
      ])
    ])
  ]
})
export class Dashboard implements OnInit {
  profile: ProfileDto = {
    fullName: '',
    onboardingCompleted: true,
    unitPreference: 'kg',
    daysPerWeek: 4,
    trainingGoal: '',
    routineType: ''
  };
  
  /** El perfil es el dato del que depende toda la pantalla. */
  cargando = true;

  streak = 0;
  weeklyProgress = 0;
  daysTrainedThisWeek = [false, false, false, false, false, false, false];
  
  hasActiveRoutine = false;
  activeRoutine: any = null;

  /**
   * El dia que toca hoy, no el primero de la rutina.
   *
   * La pantalla ensenaba `days[0]` fijo: si ayer hiciste Torso A, hoy te seguia
   * proponiendo Torso A. Se calcula mirando cual fue el ultimo dia que
   * completaste y avanzando uno en la rotacion.
   */
  diaDeHoy: any = null;

  /** Hay una sesion a medias: el heroe pasa a ofrecer retomarla. */
  hayPendiente = false;
  
  weightCurrent = '';
  weightDelta = '';
  hayPeso = false;
  /*
   * En kilos, no en toneladas ya formateadas: quien decide como se ensena es el
   * servicio de unidades, y necesita el numero crudo para poder pasarlo a libras.
   */
  volumenSemanaKg = 0;
  volumenPrevioKg = 0;

  /** Dias distintos con entrenamiento esta semana (no sesiones). */
  diasEntrenadosSemana = 0;

  /** Estimacion a partir de los ejercicios reales del dia, no un valor fijo. */
  duracionEstimada = 45;

  /** Ejercicios del dia de hoy, para decirlo antes de entrar. */
  ejerciciosDeHoy = 0;

  /**
   * Las ultimas sesiones cerradas.
   *
   * Debajo de las cifras quedaba un palmo de pantalla en negro. Esto no es
   * relleno: es lo unico que se pregunta uno en la pantalla de inicio despues de
   * "que hago hoy" —que hice la ultima vez—, y sale de la misma peticion que ya
   * se hacia para saber por que dia iba la rotacion.
   */
  ultimas: Array<{ nombre: string; cuando: string; volumenKg: number }> = [];
  
  initialRecommendation: Recommendation | null = null;

  /** Kilos o libras. Solo cambia lo que se pinta. */
  unidades = inject(UnitsService);
  private analysis = inject(AnalysisService);

  /** Indice de hoy en la tira de la semana: 0 = lunes, 6 = domingo. */
  indiceHoy = 0;

  readonly letrasSemana = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  private readonly nombresSemana = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

  /** Si ya has entrenado hoy. Cambia lo que la pantalla te propone. */
  entrenadoHoy = false;

  constructor(
    private authService: AuthService, 
    private routineService: RoutineService,
    private profileService: ProfileService,
    private workoutService: WorkoutService,
    private progressService: ProgressService,
    private router: Router
  ) {}

  /**
   * Duracion aproximada del dia: series x (tiempo de serie + descanso).
   * Antes la pantalla mostraba "~45 min" fijo para cualquier rutina.
   */
  private estimarDuracion(dia: any): number {
    if (!dia?.exercises?.length) return 45;

    const segundos = dia.exercises.reduce((total: number, ex: any) => {
      const series = ex.targetSets || 3;
      const descanso = ex.restSeconds ?? 90;
      return total + series * (40 + descanso);
    }, 0);

    return Math.max(15, Math.round(segundos / 60 / 5) * 5);
  }

  /**
   * Avanza uno en la rotacion desde el ultimo dia entrenado.
   *
   * Se pide solo la ultima sesion: con eso basta para saber por donde ibas, y
   * pedir el historial entero para leer un campo seria caro por nada.
   */
  private elegirDiaDeHoy() {
    const dias = this.activeRoutine?.days ?? [];
    if (!dias.length) return;

    const aplicar = (indice: number) => {
      this.diaDeHoy = dias[indice];
      this.duracionEstimada = this.estimarDuracion(this.diaDeHoy);
      this.ejerciciosDeHoy = this.diaDeHoy?.exercises?.length ?? 0;
    };

    aplicar(0);

    this.workoutService.getUserSessions(0, 4).subscribe({
      next: (sesiones) => {
        this.ultimas = (sesiones ?? []).slice(0, 3).map((s: any) => ({
          nombre: s.routineDay?.name || 'Entrenamiento',
          cuando: this.cuando(s.startTime),
          volumenKg: this.volumen(s.setLogs)
        }));

        const ultimo = sesiones?.[0]?.routineDay?.id;
        if (!ultimo) return;
        const i = dias.findIndex((d: any) => d.id === ultimo);
        if (i >= 0) aplicar((i + 1) % dias.length);
      },
      // Sin historial se empieza por el principio, que es lo que ya hay puesto.
      error: () => {}
    });
  }

  private volumen(series: any[] | undefined): number {
    return (series ?? []).reduce(
      (t: number, s: any) => t + (s.weightKg || 0) * (s.reps || 0), 0);
  }

  /** "Hoy", "Ayer" o la fecha corta. Nadie cuenta dias hacia atras de cabeza. */
  private cuando(iso?: string): string {
    if (!iso) return '';
    const f = new Date(iso);
    const hoy = new Date();
    const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dias = Math.round((dia(hoy) - dia(f)) / 86400000);

    if (dias <= 0) return 'Hoy';
    if (dias === 1) return 'Ayer';
    if (dias < 7) return `Hace ${dias} días`;
    return f.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  /**
   * Una linea sobre como va la semana, o nada.
   *
   * Antes habia una tarjeta de "RECOMENDACION" con un texto fijo escrito a mano
   * ("Hoy toca descanso activo...") que no se actualizaba nunca: decia lo mismo
   * hubieras entrenado o no, y contradecia al boton de al lado que te mandaba a
   * entrenar. Ahora sale de lo que ha pasado de verdad.
   *
   * Siempre devuelve algo, porque la tarjeta esta siempre. El ultimo caso —el
   * de los dias que faltan— se puede calcular desde el primer dia, asi que no
   * hay ningun estado en el que haya que inventarse una frase.
   */
  get mensajeDelDia(): string {
    const objetivo = this.profile.daysPerWeek || 0;
    const faltan = objetivo - this.diasEntrenadosSemana;

    if (this.hayPendiente) {
      return 'Tienes un entrenamiento a medias. Puedes seguir donde estabas o '
           + 'empezar otro; lo que dejaste se queda guardado.';
    }
    if (objetivo > 0 && this.diasEntrenadosSemana >= objetivo) {
      return `Semana completa: ${this.diasEntrenadosSemana} de ${objetivo}. `
           + 'Lo que hagas de aquí al domingo es propina.';
    }
    if (this.entrenadoHoy) {
      return faltan > 0
        ? `Ya has entrenado hoy. Te ${faltan === 1 ? 'queda 1 día' : 'quedan ' + faltan + ' días'} para cerrar la semana.`
        : 'Ya has entrenado hoy. Descansa o haz algo de movilidad.';
    }
    if (this.streak >= 3) {
      return `Llevas ${this.streak} días seguidos. Hoy es el que lo mantiene.`;
    }
    if (faltan > 0) {
      return faltan === 1
        ? 'Te queda 1 día para cumplir tu objetivo de la semana.'
        : `Te quedan ${faltan} días para cumplir tu objetivo de la semana.`;
    }
    return 'Cuando registres unas cuantas sesiones, aquí te iremos diciendo cómo vas.';
  }

  /** Texto para lectores de pantalla: la tira de dias es solo color. */
  etiquetaDia(indice: number, entrenado: boolean): string {
    const dia = this.nombresSemana[indice];
    if (entrenado) return `${dia}: entrenado`;
    return indice === this.indiceHoy ? `${dia}: hoy, sin entrenar` : `${dia}: sin entrenar`;
  }

  /** Empieza el entrenamiento de hoy. La accion principal de la pantalla. */
  empezarHoy() {
    if (this.diaDeHoy?.id) {
      this.router.navigate(['/workout', this.diaDeHoy.id]);
    }
  }

  ngOnInit() {
    const user = this.authService.getCurrentUserValue();
    if (user) {
      // 1. Fetch Profile
      this.profileService.getMyProfile().subscribe({
        next: (profile) => {
          this.profile = profile;
          // El servidor manda: si entras desde otro dispositivo, la preferencia
          // te sigue en vez de quedarse en la del navegador.
          this.unidades.aplicarDelPerfil(profile.unitPreference);
          this.cargando = false;
          if (!profile.onboardingCompleted) {
            this.router.navigate(['/onboarding']);
          }
        },
        error: () => {
          // Se deja de mostrar el esqueleto igualmente: un esqueleto eterno es
          // peor que una pantalla con datos incompletos.
          this.cargando = false;
        }
      });
      
      // 2. Fetch Active Routine
      this.routineService.getUserRoutines().subscribe({
        next: (routines) => {
          if (routines && routines.length > 0) {
            this.hasActiveRoutine = true;
            // La activa, no la primera que devuelva la lista.
            this.activeRoutine = routines.find((r: any) => r.isActive) ?? routines[0];
            this.elegirDiaDeHoy();
          } else {
            this.initialRecommendation = {
                routineName: 'Push / Pull / Legs',
                routineType: 'ppl',
                days: ['Lunes', 'Miércoles', 'Viernes', 'Sábado'],
                message: 'Todavía no tienes ninguna rutina. Completa el cuestionario inicial y te generamos una.'
            };
          }
        }
      });

      // 3. Fetch Calendar & Weekly Progress
      const today = new Date();
      const currentDayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1; // 0=L, 6=D
      this.indiceHoy = currentDayOfWeek;
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - currentDayOfWeek);
      startOfWeek.setHours(0, 0, 0, 0);

      /*
        El calendario se pide por meses, y la semana en curso no siempre cabe
        en uno. Antes se pedia solo el mes de hoy: quien abriera la app un
        martes 2 veia "0 entrenamientos esta semana" aunque hubiera entrenado
        el lunes 1, porque el lunes caia en el mes anterior y no venia en la
        respuesta. Pasaba en los primeros dias de casi todos los meses.

        Asi que se piden los meses que la semana toca de verdad: uno, o dos
        cuando empieza en el mes anterior.
       */
      const meses = [{ mes: today.getMonth() + 1, anio: today.getFullYear() }];
      if (startOfWeek.getMonth() !== today.getMonth()) {
        meses.unshift({ mes: startOfWeek.getMonth() + 1, anio: startOfWeek.getFullYear() });
      }

      forkJoin(meses.map(m => this.progressService.getCalendarDays(m.mes, m.anio))).subscribe({
        next: (resumenes) => {
          // La racha la calcula el servidor sobre todo el historial, no sobre
          // el mes pedido, asi que vale la de cualquiera de las respuestas.
          this.streak = resumenes[resumenes.length - 1].currentStreak;

          const diasUnicos = new Set<string>();
          let weekVolume = 0;

          for (const resumen of resumenes) {
            for (const d of resumen.days) {
              const date = new Date(d.date + 'T12:00:00');
              if (date >= startOfWeek && date <= today) {
                const dayIdx = date.getDay() === 0 ? 6 : date.getDay() - 1;
                this.daysTrainedThisWeek[dayIdx] = true;
                // Contar DIAS distintos: dos sesiones el mismo dia son un dia.
                diasUnicos.add(d.date);
                weekVolume += d.totalVolumeKg;
              }
            }
          }

          this.diasEntrenadosSemana = diasUnicos.size;
          this.entrenadoHoy = this.daysTrainedThisWeek[currentDayOfWeek];
          this.weeklyProgress = diasUnicos.size;
          this.volumenSemanaKg = weekVolume;
        }
      });
      
      // La semana pasada, para dar contexto al volumen de esta. El campo
      // existia pero nunca se rellenaba, asi que siempre decia "Primera semana".
      this.analysis.getWeeklyVolume(2).subscribe({
        next: (semanas) => {
          const lunes = new Date(today);
          lunes.setDate(today.getDate() - (today.getDay() === 0 ? 6 : today.getDay() - 1));
          const isoLunes = lunes.toISOString().slice(0, 10);
          // La mas reciente de las anteriores al lunes; el orden del API no importa.
          const previa = semanas.filter(w => w.weekStart < isoLunes)
              .sort((a, b) => b.weekStart.localeCompare(a.weekStart))[0];
          this.volumenPrevioKg = previa?.volumeKg ?? 0;
        },
        error: () => { this.volumenPrevioKg = 0; }
      });

      // 4. Peso. La etiqueta dice "este mes", asi que se compara con el
      // registro de hace ~30 dias, no con la pesada anterior: entre dos
      // seguidas solo hay ruido de agua y de comida. Y se ordena antes: el
      // ultimo del array no tiene por que ser el mas reciente.
      this.progressService.getWeightLogs().subscribe({
        next: (logs) => {
          const ordenados = [...logs].sort((a, b) => a.loggedDate.localeCompare(b.loggedDate));
          if (!ordenados.length) return;

          const ultimo = ordenados[ordenados.length - 1];
          this.weightCurrent = ultimo.weight.toString();
          this.hayPeso = true;

          const hace30 = new Date(today); hace30.setDate(today.getDate() - 30);
          const iso = hace30.toISOString().slice(0, 10);
          const referencia = ordenados.filter(l => l.loggedDate <= iso).pop()
                          ?? (ordenados.length > 1 ? ordenados[0] : undefined);
          if (referencia && referencia !== ultimo) {
            const delta = this.unidades.peso(ultimo.weight - referencia.weight) ?? 0;
            this.weightDelta = delta > 0 ? '+' + delta.toFixed(1) : delta.toFixed(1);
          }
        }
      });
    }
  }
}
