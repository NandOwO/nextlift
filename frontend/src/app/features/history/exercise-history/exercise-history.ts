import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { AnalysisService } from '../../../core/services/analysis.service';
import { UnitsService } from '../../../core/services/units.service';
import { ExerciseHistory, ExerciseHistoryPoint } from '../../../shared/models/analysis.model';
import { mensajeDeError } from '../../../core/interceptors/auth.interceptor';

/**
 * Progresión de un ejercicio concreto.
 *
 * Es lo que más se consulta a mitad de sesión —"¿cuánto levanté la última vez
 * en banca?"— y hasta ahora era imposible: el histórico solo se podía mirar
 * sesión a sesión, no ejercicio a ejercicio.
 *
 * La gráfica se dibuja con SVG a mano en vez de con Chart.js. Son unos pocos
 * puntos y una línea; traerse 200 kB de librería para esto no sale a cuenta,
 * sobre todo cuando esta pantalla se abre desde el gimnasio con mala cobertura.
 */
@Component({
  selector: 'app-exercise-history',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas">
      <header class="sticky top-0 z-40 border-b border-border-custom bg-canvas/95 backdrop-blur"
              style="padding-top: env(safe-area-inset-top, 0px);">
        <div class="screen flex items-center gap-3 py-4">
          <button type="button" (click)="volver()" aria-label="Volver" class="btn-icon">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/>
            </svg>
          </button>
          <h1 class="m-0 truncate text-xl font-black tracking-tight text-text-primary">
            {{ datos()?.exerciseName || 'Ejercicio' }}
          </h1>
        </div>
      </header>

      <main class="screen py-6 flex flex-col gap-4">

        <p *ngIf="cargando()" class="m-0 py-10 text-center text-sm text-subtle">Cargando tu historial…</p>
        <p *ngIf="error()" class="form-error">{{ error() }}</p>

        <ng-container *ngIf="datos() as d">

          <!-- La mejor marca va primero: es la respuesta a "¿voy mejorando?" -->
          <div *ngIf="d.record as r" class="card border-accent/30">
            <p class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-accent">Tu mejor marca</p>
            <p class="m-0 mt-1 text-3xl font-black tabular-nums text-text-primary">
              {{ r.weightKg }} kg <span class="text-xl text-subtle">× {{ r.reps }}</span>
            </p>
            <p class="m-0 mt-1 text-sm text-subtle">
              {{ unidades.peso(r.estimated1rm) }} {{ unidades.unidadPeso() }} de 1RM estimado · {{ fechaLarga(r.achievedOn) }}
            </p>
          </div>

          <!-- Curva de 1RM estimado -->
          <div class="card" *ngIf="puntos().length >= 2">
            <div class="flex items-baseline justify-between">
              <h2 class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">Progresión</h2>
              <span class="text-sm" [class.text-success]="mejora() > 0" [class.text-subtle]="mejora() <= 0">
                {{ mejora() > 0 ? '+' : '' }}{{ unidades.peso(mejora()) }} {{ unidades.unidadPeso() }} desde el principio
              </span>
            </div>

            <svg [attr.viewBox]="'0 0 300 110'" class="mt-3 w-full" role="img"
                 [attr.aria-label]="'Evolución del 1RM estimado en ' + d.exerciseName">
              <defs>
                <!--
                  El degradado da cuerpo a la línea: una polilínea sola sobre
                  fondo oscuro se lee como un garabato, y con el área debajo se
                  lee como una magnitud que sube.
                -->
                <linearGradient id="areaProgresion" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stop-color="rgb(var(--accent))" stop-opacity="0.30"/>
                  <stop offset="65%"  stop-color="rgb(var(--accent))" stop-opacity="0.10"/>
                  <stop offset="100%" stop-color="rgb(var(--accent))" stop-opacity="0.04"/>
                </linearGradient>
              </defs>

              <!-- Rejilla mínima: tres líneas, solo para dar referencia -->
              <line *ngFor="let y of [20, 60, 100]" x1="0" [attr.y1]="y" x2="300" [attr.y2]="y"
                    stroke="rgb(var(--border-custom) / 0.6)" stroke-width="1" stroke-dasharray="3 5"/>

              <path class="area" [attr.d]="rutaArea()" fill="url(#areaProgresion)" stroke="none"/>

              <path class="linea" [attr.d]="rutaLinea()" fill="none"
                    stroke="rgb(var(--accent))" stroke-width="2.5"
                    stroke-linecap="round" stroke-linejoin="round"/>

              <!-- Último punto marcado: es "dónde estás ahora" -->
              <circle *ngIf="ultimoPunto() as p" [attr.cx]="p.x" [attr.cy]="p.y" r="4.5"
                      fill="rgb(var(--accent))" stroke="rgb(var(--canvas))" stroke-width="2"/>
            </svg>

            <div class="mt-1 flex justify-between text-2xs text-faint">
              <span>{{ fechaCorta(puntos()[0].date) }}</span>
              <span>{{ fechaCorta(puntos()[puntos().length - 1].date) }}</span>
            </div>
          </div>

          <!-- Sesión a sesión, de la más reciente hacia atrás -->
          <div class="card">
            <h2 class="m-0 mb-3 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">
              Sesión a sesión
            </h2>

            <p *ngIf="!puntos().length" class="m-0 text-sm text-subtle">
              Todavía no has registrado ninguna serie de este ejercicio.
            </p>

            <ul class="m-0 flex flex-col p-0 list-none">
              <li *ngFor="let p of puntosInversos(); let i = index; let ultimo = last"
                  class="fila flex items-center justify-between gap-3 py-2.5"
                  [class.border-b]="!ultimo"
                  [class.border-border-custom]="!ultimo"
                  [style.animation-delay]="(i * 35) + 'ms'">
                <span class="text-sm text-muted">{{ fechaLarga(p.date) }}</span>
                <span class="flex items-baseline gap-2 tabular-nums">
                  <span class="font-bold text-text-primary">{{ unidades.peso(p.topWeightKg) }} {{ unidades.unidadPeso() }}</span>
                  <span class="text-sm text-subtle">{{ p.sets }} {{ p.sets === 1 ? 'serie' : 'series' }}</span>
                </span>
              </li>
            </ul>
          </div>

          <p class="m-0 px-1 text-2xs leading-relaxed text-faint">
            El 1RM estimado usa la fórmula de Epley sobre tus series. Sirve para comparar
            sesiones entre sí, no para decidir a ciegas cuánto cargar.
          </p>
        </ng-container>
      </main>
    </div>
  `,
  styles: [`
    /* La línea se dibuja sola: transmite progresión mejor que aparecer de golpe. */
    .linea {
      stroke-dasharray: 1000;
      stroke-dashoffset: 1000;
      animation: dibujar 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes dibujar { to { stroke-dashoffset: 0; } }

    /* El área entra detrás de la línea, ya trazada: si aparecieran a la vez, el
       relleno adelantaría al trazo y se vería el final antes de dibujarlo. */
    .area { animation: revelar 500ms ease-out 700ms backwards; }
    @keyframes revelar { from { opacity: 0; } to { opacity: 1; } }

    .fila { animation: entrar 300ms ease-out backwards; }
    @keyframes entrar {
      from { opacity: 0; transform: translateY(4px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    @media (prefers-reduced-motion: reduce) {
      .linea { animation: none; stroke-dashoffset: 0; }
      .area, .fila { animation: none; }
    }
  `]
})
export class ExerciseHistoryScreen {

  /** Kilos o libras: solo cambia lo que se pinta. */
  unidades = inject(UnitsService);


  private ruta = inject(ActivatedRoute);
  private analysis = inject(AnalysisService);
  private location = inject(Location);

  datos = signal<ExerciseHistory | null>(null);
  cargando = signal(true);
  error = signal('');

  puntos = computed(() => this.datos()?.points ?? []);
  puntosInversos = computed(() => [...this.puntos()].reverse());

  constructor() {
    const id = this.ruta.snapshot.paramMap.get('exerciseId');
    if (!id) {
      this.cargando.set(false);
      this.error.set('Falta el ejercicio.');
      return;
    }

    this.analysis.getExerciseHistory(id).subscribe({
      next: (d) => { this.datos.set(d); this.cargando.set(false); },
      error: (e) => {
        this.cargando.set(false);
        this.error.set(mensajeDeError(e, 'No se pudo cargar el historial.'));
      }
    });
  }

  /** Diferencia entre la primera sesión y la última, en kilos de 1RM estimado. */
  mejora = computed(() => {
    const p = this.puntos();
    if (p.length < 2) return 0;
    return Math.round((p[p.length - 1].estimated1rm - p[0].estimated1rm) * 10) / 10;
  });

  /**
   * Convierte los puntos en una polilínea. La escala vertical se ajusta al rango
   * real con un margen del 10 %: con una escala desde cero, unas mejoras de 2 kg
   * sobre 100 se verían como una línea plana.
   */
  rutaLinea = computed(() => this.coordenadas()
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' '));

  /** La misma línea, cerrada contra el suelo para poder rellenarla. */
  rutaArea = computed(() => {
    const c = this.coordenadas();
    if (c.length < 2) return '';
    const suelo = 110;
    return `M ${c[0].x} ${suelo} `
         + c.map(p => `L ${p.x} ${p.y}`).join(' ')
         + ` L ${c[c.length - 1].x} ${suelo} Z`;
  });

  ultimoPunto = computed(() => this.coordenadas().at(-1) ?? null);

  private coordenadas = computed(() => {
    const p = this.puntos();
    if (p.length < 2) return [] as { x: number; y: number }[];

    const valores = p.map(v => v.estimated1rm);
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const margen = (max - min) * 0.1 || 1;
    const suelo = min - margen;
    const techo = max + margen;

    return p.map((v, i) => ({
      x: Math.round((i / (p.length - 1)) * 296) + 2,
      y: Math.round(105 - ((v.estimated1rm - suelo) / (techo - suelo)) * 100)
    }));
  });

  volver(): void {
    if (window.history.length > 1) {
      this.location.back();
    }
  }

  fechaLarga(iso: string): string {
    return new Date(iso + 'T12:00:00')
      .toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
  }

  fechaCorta(iso: string): string {
    return new Date(iso + 'T12:00:00')
      .toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }
}
