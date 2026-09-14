import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface PuntoSerie {
  /** ISO yyyy-mm-dd. */
  fecha: string;
  /** Ya en la unidad que se enseña. */
  valor: number;
}

/**
 * Gráfica de línea con área, para series en el tiempo (peso corporal, 1RM).
 *
 * Dibujada a mano en SVG: son unas decenas de puntos y una curva, y traerse
 * una librería de gráficas para esto es lo que hacía que toda la app cargara
 * 62 kB de más en cada arranque.
 *
 * Existe como componente compartido porque el mismo dato —el peso— se
 * enseñaba de dos formas distintas: una rayita de 40 px sin valores en
 * Progreso y una gráfica entera con área en Perfil. Ahora es la misma en los
 * dos sitios.
 *
 * Las etiquetas (valores, fechas) van en HTML y no dentro del SVG a propósito:
 * el SVG escala con la anchura y un texto de 9 unidades sale de 8 px en un
 * móvil estrecho y de 14 en escritorio. Fuera del SVG, el texto mide siempre
 * lo que dice la hoja de estilos.
 */
@Component({
  selector: 'app-grafica-linea',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex gap-3">
      <!-- Área de dibujo -->
      <div class="relative min-w-0 flex-1">
        <svg [attr.viewBox]="'0 0 ' + ANCHO + ' ' + ALTO" preserveAspectRatio="none"
             class="block w-full" [style.height.px]="altoPx" role="img" [attr.aria-label]="descripcion">
          <defs>
            <linearGradient [attr.id]="idDegradado" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stop-color="rgb(var(--accent))" stop-opacity="0.28"/>
              <stop offset="70%"  stop-color="rgb(var(--accent))" stop-opacity="0.08"/>
              <stop offset="100%" stop-color="rgb(var(--accent))" stop-opacity="0.02"/>
            </linearGradient>
          </defs>

          <!-- Tres guías: techo, mitad y suelo del rango real. -->
          <line *ngFor="let y of guias" x1="0" [attr.y1]="y" [attr.x2]="ANCHO" [attr.y2]="y"
                stroke="rgb(var(--border-custom))" stroke-width="1" vector-effect="non-scaling-stroke"
                stroke-dasharray="3 5"/>

          <path [attr.d]="rutaArea" [attr.fill]="'url(#' + idDegradado + ')'" stroke="none"/>
          <path class="linea" [attr.d]="rutaLinea" fill="none" stroke="rgb(var(--accent))"
                stroke-width="2.5" vector-effect="non-scaling-stroke"
                stroke-linecap="round" stroke-linejoin="round"/>
        </svg>

        <!--
          El último punto y su valor van en HTML encima del SVG: con
          preserveAspectRatio="none" un círculo dentro saldría ovalado.
        -->
        <div *ngIf="ultimo as p" class="pointer-events-none absolute" aria-hidden="true"
             [style.left.%]="p.x / ANCHO * 100" [style.top.%]="p.y / ALTO * 100">
          <span class="punto absolute -left-[5px] -top-[5px] block h-2.5 w-2.5 rounded-full
                       border-2 border-surface bg-accent"></span>
          <!-- La unidad en fuente de cuerpo: Bebas no tiene minúsculas y "KG" chirría. -->
          <span class="absolute bottom-2.5 right-0 whitespace-nowrap rounded-md bg-accent px-1.5 py-0.5
                       font-display text-sm tracking-wide text-canvas">
            {{ numero(p.valor) }}<span *ngIf="unidad" class="font-body text-2xs font-semibold"> {{ unidad }}</span>
          </span>
        </div>
      </div>

      <!-- Escala: el techo y el suelo del rango que se está viendo. -->
      <div class="flex w-8 shrink-0 flex-col justify-between text-right text-2xs tabular-nums text-faint"
           [style.height.px]="altoPx" aria-hidden="true">
        <span>{{ numero(techo) }}</span>
        <span>{{ numero(suelo) }}</span>
      </div>
    </div>

    <div class="mt-1.5 flex justify-between pr-11 text-2xs text-faint">
      <span>{{ fechaCorta(puntos[0]?.fecha) }}</span>
      <span>{{ fechaCorta(puntos[puntos.length - 1]?.fecha) }}</span>
    </div>
  `,
  styles: [`
    .linea {
      stroke-dasharray: 2000;
      stroke-dashoffset: 2000;
      animation: trazar 900ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes trazar { to { stroke-dashoffset: 0; } }
    .punto { animation: aparecer 300ms 700ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
    @keyframes aparecer { from { transform: scale(0); } to { transform: scale(1); } }
    @media (prefers-reduced-motion: reduce) {
      .linea { animation: none; stroke-dashoffset: 0; }
      .punto { animation: none; }
    }
  `]
})
export class GraficaLinea {

  readonly ANCHO = 300;
  readonly ALTO = 100;

  @Input() altoPx = 120;
  @Input() unidad = '';
  @Input() descripcion = 'Evolución';
  /** Decimales al formatear valores. */
  @Input() decimales = 1;

  /** Un id distinto por instancia: dos gráficas en la misma página no pueden compartir el degradado. */
  readonly idDegradado = 'area-' + Math.random().toString(36).slice(2, 8);

  puntos: PuntoSerie[] = [];
  rutaLinea = '';
  rutaArea = '';
  ultimo: { x: number; y: number; valor: number } | null = null;
  techo = 0;
  suelo = 0;
  guias = [8, 50, 92];

  @Input() set serie(v: PuntoSerie[] | null) {
    this.puntos = (v ?? []).filter(p => Number.isFinite(p.valor));
    this.montar();
  }

  /**
   * La escala vertical se ajusta al rango real con un margen del 10 %. Desde
   * cero, bajar de 78 a 76 kilos saldría como una raya plana pegada al techo:
   * el progreso de un mes se volvería invisible.
   */
  private montar(): void {
    if (this.puntos.length < 2) {
      this.rutaLinea = this.rutaArea = '';
      this.ultimo = null;
      return;
    }

    const valores = this.puntos.map(p => p.valor);
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const margen = (max - min) * 0.1 || Math.max(0.5, Math.abs(max) * 0.02);
    this.suelo = min - margen;
    this.techo = max + margen;

    const margenY = 8; // el punto final no se corta contra el borde
    const util = this.ALTO - margenY * 2;
    const coords = valores.map((v, i) => ({
      x: (i / (valores.length - 1)) * this.ANCHO,
      y: this.ALTO - margenY - ((v - this.suelo) / (this.techo - this.suelo)) * util,
      valor: v
    }));

    this.rutaLinea = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${r(c.x)} ${r(c.y)}`).join(' ');
    this.rutaArea = `M ${r(coords[0].x)} ${this.ALTO} `
      + coords.map(c => `L ${r(c.x)} ${r(c.y)}`).join(' ')
      + ` L ${r(coords[coords.length - 1].x)} ${this.ALTO} Z`;
    this.ultimo = coords[coords.length - 1];
  }

  numero(v: number): string {
    return Number.isInteger(v) ? String(v) : v.toFixed(this.decimales);
  }

  fechaCorta(iso?: string): string {
    if (!iso) return '';
    // Mediodía para que una fecha suelta no se desplace un día por zona horaria.
    return new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }
}

const r = (n: number) => Math.round(n * 10) / 10;
