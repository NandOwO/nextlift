import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MuscleVolume } from '../../../../shared/models/analysis.model';
import { UnitsService } from '../../../../core/services/units.service';
import {
  ESTRUCTURA_ESPALDA, ESTRUCTURA_FRENTE,
  MUSCULOS_ESPALDA, MUSCULOS_FRENTE, PiezaCuerpo,
  VISTA_ESPALDA, VISTA_FRENTE
} from './cuerpo.data';

/**
 * Mapa muscular.
 *
 * Colorea una silueta anatómica según el volumen acumulado por grupo. El backend
 * normaliza a 0-1 sobre el grupo más trabajado: en kilos absolutos la pierna
 * gana siempre, y lo que interesa es el reparto.
 *
 * Sirve para lo que nadie ve en una hoja de cálculo: darse cuenta de que llevas
 * un mes sin tocar la espalda.
 *
 * La silueta se porta de la app original en {@link ./cuerpo.data.ts}. La versión
 * anterior la dibujaba con una docena de curvas aproximadas y parecía un
 * pictograma de aeropuerto; un cuerpo que no se reconoce como cuerpo no consigue
 * que nadie se mire en él.
 */
@Component({
  selector: 'app-muscle-heatmap',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <!-- Misma cabecera que el resto de tarjetas de Progreso: título en Bebas, nota debajo. -->
      <div class="mb-1">
        <h3 class="m-0 font-display text-lg font-normal tracking-wide text-text-primary">Reparto muscular</h3>
        <p class="m-0 text-2xs text-faint">Últimos {{ dias }} días · qué has trabajado y qué no</p>
      </div>

      <p *ngIf="!datos.length" class="m-0 py-8 text-center text-sm text-subtle">
        Entrena unas cuantas sesiones y aquí verás qué estás trabajando de más
        y de menos.
      </p>

      <ng-container *ngIf="datos.length">
        <!--
          Frente y espalda a la vez. Alternarlas con un botón esconde justo la
          mitad que suele estar sin trabajar, que es la que hay que ver.
        -->
        <div class="mt-3 grid grid-cols-2 gap-3">
          <figure class="m-0" *ngFor="let vista of vistas; let iv = index">
            <svg [attr.viewBox]="vista.caja"
                 class="block h-auto w-full"
                 [attr.role]="iv === 0 ? 'img' : null"
                 [attr.aria-label]="iv === 0 ? resumenAccesible() : null"
                 [attr.aria-hidden]="iv === 0 ? null : true">

              <!-- Contorno, cabeza, manos y pies: nunca se colorean. -->
              <path *ngFor="let d of vista.estructura" [attr.d]="d" [attr.fill]="tinta"></path>

              <path *ngFor="let p of vista.musculos; let i = index"
                    class="musculo"
                    [attr.d]="p.d"
                    [attr.fill]="color(p.g)"
                    [style.animation-delay]="(i * 8) + 'ms'"
                    (click)="seleccionar(p.g)"
                    [attr.tabindex]="0"
                    (keydown.enter)="seleccionar(p.g)"
                    [class.activo]="seleccionado === p.g">
                <title>{{ etiquetaLarga(p.g) }}</title>
              </path>
            </svg>

            <figcaption class="mt-1 text-center text-2xs font-medium text-faint">
              {{ vista.nombre }}
            </figcaption>
          </figure>
        </div>

        <!--
          Escala. Sin ella el color no significa nada: "naranja fuerte" solo se
          entiende si dice respecto a qué.
        -->
        <div class="mt-4 flex items-center gap-3">
          <span class="text-2xs text-faint">Sin tocar</span>
          <span class="escala h-1.5 flex-1 rounded-full"></span>
          <span class="text-2xs text-faint">Lo que más</span>
        </div>

        <!-- El mapa da la forma; la lista da el dato. -->
        <ul class="m-0 mt-4 flex list-none flex-col gap-2 p-0">
          <li *ngFor="let m of top; let i = index"
              class="fila flex items-center gap-3"
              [style.animation-delay]="(i * 45) + 'ms'"
              [class.destacada]="seleccionado === m.muscle">
            <span class="w-24 shrink-0 truncate text-sm"
                  [class.text-text-primary]="i === 0"
                  [class.text-muted]="i !== 0">{{ nombre(m.muscle) }}</span>

            <span class="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas">
              <span class="barra block h-full rounded-full"
                    [style.width.%]="m.intensity * 100"
                    [style.background]="color(m.muscle)"
                    [style.animation-delay]="(i * 45) + 'ms'"></span>
            </span>

            <span class="w-14 shrink-0 text-right text-2xs tabular-nums text-subtle">
              {{ unidades.volumen(m.volumeKg) }}
            </span>
          </li>
        </ul>

        <p *ngIf="olvidado" class="m-0 mt-4 rounded-xl border border-border-custom bg-canvas/40 px-3 py-2.5 text-sm text-muted">
          Llevas {{ dias }} días sin tocar <strong class="text-text-primary">{{ nombre(olvidado) }}</strong>.
        </p>
      </ng-container>
    </div>
  `,
  styles: [`
    /*
     * El color entra, no aparece: 154 trazos apareciendo a la vez es un
     * parpadeo. Escalonados con 8 ms el cuerpo "se enciende" de arriba abajo.
     */
    .musculo {
      transition: fill 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out;
      animation: encender 420ms ease-out backwards;
      cursor: pointer;
      outline: none;
    }
    @keyframes encender { from { opacity: 0; } to { opacity: 1; } }

    .musculo:hover,
    .musculo:focus-visible { opacity: 0.75; }

    .musculo.activo {
      /* El resplandor marca la selección, que es estado, no adorno. */
      filter: drop-shadow(0 0 6px rgb(var(--accent) / 0.7));
    }

    .escala {
      background: linear-gradient(
        to right,
        rgb(var(--border-custom)),
        rgb(var(--accent) / 0.45),
        rgb(var(--accent))
      );
    }

    .barra {
      transform-origin: left;
      animation: crecer 620ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }
    @keyframes crecer { from { transform: scaleX(0); } to { transform: scaleX(1); } }

    .fila { transition: opacity 200ms ease-out; }
    .fila.destacada { opacity: 1; }

    @media (prefers-reduced-motion: reduce) {
      .musculo, .barra { animation: none; }
      .musculo { transition: fill 1ms; }
    }
  `]
})
export class MuscleHeatmap {

  /** Toneladas o libras, segun lo elegido. */
  unidades = inject(UnitsService);


  @Input() set volumen(v: MuscleVolume[] | null) {
    this.datos = v ?? [];
    this.mapa = new Map(this.datos.map(d => [d.muscle, d.intensity]));
    this.porNombre = new Map(this.datos.map(d => [d.muscle, d]));
  }
  @Input() dias = 28;

  datos: MuscleVolume[] = [];
  seleccionado: string | null = null;

  private mapa = new Map<string, number>();
  private porNombre = new Map<string, MuscleVolume>();

  /** Contorno y partes que no son músculo. */
  readonly tinta = 'rgb(var(--border-custom) / 0.35)';

  readonly vistas: Array<{
    nombre: string; caja: string; estructura: string[]; musculos: PiezaCuerpo[];
  }> = [
    { nombre: 'Frente',  caja: VISTA_FRENTE,  estructura: ESTRUCTURA_FRENTE,  musculos: MUSCULOS_FRENTE },
    { nombre: 'Espalda', caja: VISTA_ESPALDA, estructura: ESTRUCTURA_ESPALDA, musculos: MUSCULOS_ESPALDA }
  ];

  /** Getter, no computed(): `datos` es una propiedad, no una señal. */
  get top(): MuscleVolume[] {
    return this.datos.slice(0, 6);
  }

  /**
   * El grupo con volumen cero que más se echa en falta. Es el dato accionable:
   * lo que ya entrenas lo sabes; lo que llevas un mes sin tocar, no.
   */
  get olvidado(): string | null {
    const conocidos = ['espalda', 'pecho', 'hombros', 'cuadriceps', 'isquios', 'gluteos'];
    return conocidos.find(g => (this.mapa.get(g) ?? 0) <= 0) ?? null;
  }

  /**
   * Un grupo sin trabajar no se deja invisible: se pinta apagado. Un hueco en la
   * silueta se lee como un fallo de dibujo; un músculo gris se lee como "esto no
   * lo has tocado", que es el mensaje.
   *
   * La rampa mezcla opacidad y luminosidad en vez de solo opacidad: sobre fondo
   * oscuro, el naranja al 30% es casi marrón y la diferencia entre 30% y 60% no
   * se aprecia. Con la mezcla, los extremos se distinguen de un vistazo.
   *
   * El suelo es bajo a propósito. Con un suelo alto, un grupo al 5% salía casi
   * tan encendido como uno al 40%, y el mapa decía que entrenas todo.
   */
  color(grupo: string): string {
    const i = this.mapa.get(grupo) ?? 0;
    if (i <= 0) {
      return 'rgb(var(--border-custom) / 0.5)';
    }
    const alfa = (0.15 + i * 0.85).toFixed(2);
    const luz = Math.round(i * 18);   // hasta un 18% hacia el blanco en la cima
    return `color-mix(in srgb, rgb(var(--accent) / ${alfa}) ${100 - luz}%, white ${luz}%)`;
  }

  seleccionar(grupo: string) {
    this.seleccionado = this.seleccionado === grupo ? null : grupo;
  }

  /**
   * Los grupos llegan del backend sin tildes ("cuadriceps", "triceps") porque
   * ahí son claves, no texto. Ponerles la tilde es cosa de la pantalla: en una
   * app en castellano, "Cuadriceps" canta.
   */
  private static readonly NOMBRES: Record<string, string> = {
    cuadriceps: 'Cuádriceps',
    triceps: 'Tríceps',
    biceps: 'Bíceps',
    gluteos: 'Glúteos',
    isquios: 'Isquios',
    gemelos: 'Gemelos',
    abdomen: 'Abdomen',
    espalda: 'Espalda',
    pecho: 'Pecho',
    hombros: 'Hombros',
    trapecio: 'Trapecio',
    antebrazos: 'Antebrazos',
    aductores: 'Aductores',
    abductores: 'Abductores',
    cuello: 'Cuello'
  };

  nombre(grupo: string | null): string {
    if (!grupo) return '';
    return MuscleHeatmap.NOMBRES[grupo]
        ?? grupo.charAt(0).toUpperCase() + grupo.slice(1);
  }

  etiquetaLarga(grupo: string): string {
    const m = this.porNombre.get(grupo);
    if (!m || m.volumeKg <= 0) {
      return `${this.nombre(grupo)}: sin trabajar en ${this.dias} días`;
    }
    return `${this.nombre(grupo)}: ${this.unidades.volumen(m.volumeKg)}`;
  }

  resumenAccesible(): string {
    if (!this.datos.length) return 'Sin datos de reparto muscular';
    const top = this.datos.slice(0, 3).map(m => this.nombre(m.muscle)).join(', ');
    return `Mapa muscular. Grupos más trabajados: ${top}.`;
  }
}
