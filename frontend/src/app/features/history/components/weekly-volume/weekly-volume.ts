import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WeeklyVolume } from '../../../../shared/models/analysis.model';
import { UnitsService } from '../../../../core/services/units.service';

/**
 * Volumen semanal en barras.
 *
 * Se dibuja a mano con divs en vez de con Chart.js: son diez barras y una línea
 * de media. Traerse una librería de gráficas de 200 kB para esto es caro, y
 * además Chart.js ya solo viaja en el fragmento de las dos pantallas que lo
 * necesitan de verdad.
 */
@Component({
  selector: 'app-weekly-volume',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <div class="flex items-baseline justify-between">
        <h3 class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">
          Volumen semanal
        </h3>
        <span class="text-xl font-black tabular-nums text-text-primary">
          {{ unidades.volumenNumero(ultimaEnKg) }} <span class="text-sm font-medium text-subtle">{{ unidades.unidadVolumen(ultimaEnKg) }}</span>
        </span>
      </div>

      <p *ngIf="!datos.length" class="m-0 py-6 text-center text-sm text-subtle">
        Cuando lleves un par de semanas entrenando, aquí verás si estás subiendo
        el volumen o aflojando.
      </p>

      <p *ngIf="datos.length && datos.length < 2"
         class="m-0 py-6 text-center text-sm text-subtle">
        Llevas una semana registrada. A partir de la segunda podrás comparar.
      </p>

      <ng-container *ngIf="datos.length >= 2">
        <div class="relative mt-4 flex h-28 items-end gap-1.5">
          <!-- Línea de media: da referencia sin necesidad de eje -->
          <div class="pointer-events-none absolute inset-x-0 border-t border-dashed border-border-custom"
               [style.bottom.%]="porcentajeMedia()"
               aria-hidden="true"></div>

          <div *ngFor="let s of datos; let i = index"
               class="group relative flex flex-1 flex-col justify-end"
               [style.height.%]="100">
            <span class="barra w-full rounded-t-lg transition-colors"
                  [class.bg-accent]="i === datos.length - 1"
                  [class.bg-border-custom]="i !== datos.length - 1"
                  [style.height.%]="altura(s)"
                  [style.animation-delay]="(i * 45) + 'ms'"
                  [attr.title]="etiqueta(s)"></span>
          </div>
        </div>

        <div class="mt-2 flex justify-between text-2xs text-faint">
          <span>{{ etiquetaSemana(datos[0]) }}</span>
          <span>{{ tendencia() }}</span>
          <span>Esta semana</span>
        </div>
      </ng-container>
    </div>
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

  /** Toneladas o libras, segun lo que tenga elegido la persona. */
  unidades = inject(UnitsService);


  @Input() set semanas(v: WeeklyVolume[] | null) {
    this.datos = v ?? [];
    this.maximo = Math.max(1, ...this.datos.map(d => d.volumeKg));
  }

  datos: WeeklyVolume[] = [];
  private maximo = 1;

  altura(s: WeeklyVolume): number {
    return Math.max(3, (s.volumeKg / this.maximo) * 100);
  }

  /*
   * Getter y no computed(): `datos` es una propiedad normal, no una señal, y
   * computed() solo se recalcula cuando cambia una señal que haya leído. Con un
   * campo corriente cachea el primer valor para siempre — que es justo por qué
   * la cabecera mostraba 0,0 t teniendo datos.
   */
  get ultimaEnKg(): number {
    const ultima = this.datos[this.datos.length - 1];
    return ultima ? ultima.volumeKg : 0;
  }

  /** Posición de la media, para dibujar la línea de referencia. */
  porcentajeMedia(): number {
    if (!this.datos.length) return 0;
    const media = this.datos.reduce((t, s) => t + s.volumeKg, 0) / this.datos.length;
    return (media / this.maximo) * 100;
  }

  /**
   * Compara la última semana con la media de las anteriores. Es más honesto que
   * compararla solo con la semana previa, que puede haber sido atípica.
   */
  tendencia(): string {
    if (this.datos.length < 3) return '';
    const previas = this.datos.slice(0, -1);
    const media = previas.reduce((t, s) => t + s.volumeKg, 0) / previas.length;
    const ultima = this.datos[this.datos.length - 1].volumeKg;
    if (media <= 0) return '';

    const variacion = Math.round(((ultima - media) / media) * 100);
    if (Math.abs(variacion) < 8) return 'en tu media';
    return variacion > 0 ? `+${variacion}% sobre tu media` : `${variacion}% bajo tu media`;
  }

  etiquetaSemana(s?: WeeklyVolume): string {
    if (!s) return '';
    const d = new Date(s.weekStart + 'T12:00:00');
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  etiqueta(s: WeeklyVolume): string {
    return `${this.etiquetaSemana(s)}: ${this.unidades.volumen(s.volumeKg)} · `
         + `${s.sessions} ${s.sessions === 1 ? 'sesión' : 'sesiones'}`;
  }
}
