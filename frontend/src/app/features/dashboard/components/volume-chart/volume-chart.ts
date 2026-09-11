import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { RouterModule } from '@angular/router';
import { LucideArrowRight } from '@lucide/angular';
import { opcionesLinea, serieLinea } from '../../../../core/charts/chart-theme';

/**
 * Volumen de las últimas semanas, en el panel.
 *
 * Traía sus propios hexadecimales (`#FF5028`, `#282828`, `#808080`) en vez de
 * los tokens, así que en tema claro pintaba gris sobre blanco. Ahora el estilo
 * sale de {@link ../../../core/charts/chart-theme}, que es el mismo que usan las
 * demás gráficas.
 */
@Component({
  selector: 'app-volume-chart',
  standalone: true,
  imports: [CommonModule, ChartModule, RouterModule, LucideArrowRight],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <div class="flex items-baseline justify-between">
        <h3 class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">
          Volumen por semana
        </h3>
        <span *ngIf="ultimo !== null" class="text-xl font-black tabular-nums text-text-primary">
          {{ ultimo }} <span class="text-sm font-medium text-subtle">t</span>
        </span>
      </div>

      <p *ngIf="data.length < 2" class="m-0 py-8 text-center text-sm text-subtle">
        A partir de la segunda semana registrada podrás comparar.
      </p>

      <div *ngIf="data.length >= 2" class="mt-4 h-36 w-full">
        <p-chart type="line" [data]="datosGrafica" [options]="opciones" height="100%"></p-chart>
      </div>

      <a routerLink="/historial"
         class="group mt-4 flex w-full items-center justify-between border-t border-border-custom pt-4
                text-sm font-semibold text-subtle no-underline transition-colors hover:text-accent">
        <span>Ver todo mi historial</span>
        <svg lucideArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1"></svg>
      </a>
    </div>
  `
})
export class VolumeChartComponent implements OnChanges {

  @Input() data: { name: string, volumen: number }[] = [];

  datosGrafica: any;
  opciones: any;
  ultimo: string | null = null;

  ngOnChanges() {
    this.montar();
  }

  private montar() {
    if (this.data.length < 2) {
      this.ultimo = null;
      return;
    }

    const valores = this.data.map(d => d.volumen);
    this.ultimo = (valores[valores.length - 1] / 1000).toFixed(1);

    // El degradado necesita un contexto de lienzo. Vale uno suelto: Chart.js
    // solo usa el CanvasGradient como valor de relleno.
    const ctx = document.createElement('canvas').getContext('2d');

    this.datosGrafica = {
      labels: this.data.map(d => d.name),
      datasets: [{ label: 'Volumen', ...serieLinea(valores, ctx, 144) }]
    };
    this.opciones = opcionesLinea('kg');
  }
}
