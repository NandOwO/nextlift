import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WeeklyVolume } from '../../../../shared/models/analysis.model';
import { UnitsService } from '../../../../core/services/units.service';

interface Semana {
  inicio: string;      // lunes, ISO
  volumenKg: number;
  sesiones: number;
  actual: boolean;
}

/**
 * Volumen semanal en barras.
 *
 * Dibujado a mano con divs: son ocho barras. Traerse una librería de gráficas
 * para esto es lo que hacía que toda la app cargara 62 kB de más por arranque.
 *
 * Siempre se enseñan las últimas ocho semanas, tengan datos o no. El backend
 * solo devuelve las semanas con sesiones, y con dos semanas sueltas el
 * gráfico era una barra gigante y otra invisible, sin la semana vacía del
 * medio: no había forma de leer "entrené, descansé una, volví".
 */
@Component({
  selector: 'app-weekly-volume',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card">
      <div class="flex items-start justify-between gap-3">
        <div>
          <span class="font-display text-lg tracking-wide text-text-primary">Volumen semanal</span>
          <p class="m-0 text-2xs text-faint">{{ lectura() }}</p>
        </div>
        <p class="m-0 shrink-0 text-right font-display text-2xl tracking-wide text-text-primary">
          {{ unidades.volumenNumero(actual.volumenKg) }}<span class="font-body text-base font-medium text-subtle">
            {{ unidades.unidadVolumen(actual.volumenKg) }}</span>
        </p>
      </div>

      <p *ngIf="!conDatos" class="m-0 py-6 text-center text-sm text-subtle">
        Cuando lleves un par de semanas entrenando, aquí verás si estás subiendo
        el volumen o aflojando.
      </p>

      <ng-container *ngIf="conDatos">
        <div class="relative mt-5 h-28">
          <!-- Media de las semanas con datos: la referencia sin necesidad de eje. -->
          <!--
            La etiqueta va a la izquierda: la barra actual, que lleva su valor
            encima, siempre es la de la derecha, y ahí chocaban.
          -->
          <div *ngIf="media > 0"
               class="pointer-events-none absolute inset-x-0 border-t border-dashed border-subtle/60"
               [style.bottom.%]="alturaDe(media)" aria-hidden="true">
            <span class="absolute left-0 -top-4 rounded bg-surface px-1 text-2xs text-subtle">
              media {{ unidades.volumen(media) }}
            </span>
          </div>

          <div class="absolute inset-0 flex items-end gap-1.5">
            <div *ngFor="let s of barras; let i = index"
                 class="relative flex h-full flex-1 flex-col justify-end"
                 [attr.title]="etiqueta(s)">

              <!-- El valor solo sobre la semana actual: es la que se está construyendo. -->
              <span *ngIf="s.actual && s.volumenKg > 0"
                    class="mb-1 text-center font-display text-sm tracking-wide text-accent">
                {{ unidades.volumenNumero(s.volumenKg) }}
              </span>

              <span class="barra block w-full rounded-t-md"
                    [ngClass]="s.actual ? 'bg-accent' : (s.volumenKg > 0 ? 'bg-steel-dim' : 'bg-border-custom/60')"
                    [style.height.%]="alturaDe(s.volumenKg)"
                    [style.animation-delay]="(i * 40) + 'ms'"></span>
            </div>
          </div>
        </div>

        <!-- Una etiqueta por barra, alineada con ella. -->
        <div class="mt-1.5 flex gap-1.5">
          <span *ngFor="let s of barras"
                class="flex-1 text-center text-2xs tabular-nums"
                [ngClass]="s.actual ? 'font-bold text-accent' : 'text-faint'">
            {{ s.actual ? 'Ahora' : diaMes(s.inicio) }}
          </span>
        </div>
      </ng-container>
    </section>
  `,
  styles: [`
    .barra {
      transform-origin: bottom;
      animation: subir 560ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
      min-height: 3px;
    }
    @keyframes subir { from { transform: scaleY(0); } to { transform: scaleY(1); } }
    @media (prefers-reduced-motion: reduce) { .barra { animation: none; } }
  `]
})
export class WeeklyVolumeChart {

  unidades = inject(UnitsService);

  private static readonly SEMANAS = 8;

  barras: Semana[] = [];
  actual: Semana = { inicio: '', volumenKg: 0, sesiones: 0, actual: true };
  media = 0;
  conDatos = false;
  private maximo = 1;

  @Input() set semanas(v: WeeklyVolume[] | null) { this.montar(v ?? []); }

  private montar(recibidas: WeeklyVolume[]): void {
    const porInicio = new Map(recibidas.map(w => [w.weekStart, w]));

    // Ocho lunes hacia atrás desde el de esta semana.
    const lunes = lunesDe(new Date());
    this.barras = [];
    for (let i = WeeklyVolumeChart.SEMANAS - 1; i >= 0; i--) {
      const d = new Date(lunes);
      d.setDate(lunes.getDate() - i * 7);
      const iso = aIso(d);
      const w = porInicio.get(iso);
      this.barras.push({
        inicio: iso,
        volumenKg: w?.volumeKg ?? 0,
        sesiones: w?.sessions ?? 0,
        actual: i === 0
      });
    }

    this.actual = this.barras[this.barras.length - 1];
    const conVolumen = this.barras.filter(s => s.volumenKg > 0);
    this.conDatos = conVolumen.length > 0;
    this.maximo = Math.max(1, ...this.barras.map(s => s.volumenKg));
    this.media = conVolumen.length
      ? conVolumen.reduce((t, s) => t + s.volumenKg, 0) / conVolumen.length
      : 0;
  }

  /** La barra más alta llena el 88 %: deja sitio al valor encima. */
  alturaDe(kg: number): number {
    return kg <= 0 ? 0 : Math.max(4, (kg / this.maximo) * 88);
  }

  /**
   * Compara esta semana con la media de las anteriores que tuvieron datos. Es
   * más honesto que compararla solo con la previa, que puede ser atípica.
   */
  lectura(): string {
    const previas = this.barras.slice(0, -1).filter(s => s.volumenKg > 0);
    if (!this.conDatos) return 'Últimas 8 semanas';
    if (previas.length < 2) return 'Últimas 8 semanas · aún sin referencia';
    if (this.actual.volumenKg <= 0) return 'Esta semana todavía no has entrenado';

    const media = previas.reduce((t, s) => t + s.volumenKg, 0) / previas.length;
    const variacion = Math.round(((this.actual.volumenKg - media) / media) * 100);
    if (Math.abs(variacion) < 8) return 'Esta semana, en tu media';
    return variacion > 0
      ? `Esta semana, ${variacion} % por encima de tu media`
      : `Esta semana, ${Math.abs(variacion)} % por debajo de tu media`;
  }

  diaMes(iso: string): string {
    const d = new Date(iso + 'T12:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}`;
  }

  etiqueta(s: Semana): string {
    const semana = `Semana del ${new Date(s.inicio + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`;
    if (s.volumenKg <= 0) return `${semana}: sin entrenamientos`;
    return `${semana}: ${this.unidades.volumen(s.volumenKg)} · ${s.sesiones} ${s.sesiones === 1 ? 'sesión' : 'sesiones'}`;
  }
}

function lunesDe(fecha: Date): Date {
  const d = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  const dia = (d.getDay() + 6) % 7; // lunes = 0
  d.setDate(d.getDate() - dia);
  return d;
}

function aIso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}
