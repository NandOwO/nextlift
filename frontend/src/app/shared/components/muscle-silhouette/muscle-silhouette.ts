import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ESTRUCTURA_ESPALDA, ESTRUCTURA_FRENTE,
  MUSCULOS_ESPALDA, MUSCULOS_FRENTE,
  VISTA_ESPALDA, VISTA_FRENTE
} from '../../../features/history/components/muscle-heatmap/cuerpo.data';

/**
 * Silueta que señala qué músculos trabaja un ejercicio.
 *
 * Dos colores y nada más: el músculo principal en naranja, los que ayudan en
 * acero. No es el mapa de calor —ese pinta intensidades acumuladas, se puede
 * tocar y lleva leyenda—, sino un diagrama fijo para la ficha de un
 * ejercicio. Componentes distintos porque hacen cosas distintas; los trazos
 * salen del mismo `cuerpo.data.ts`, que es el dato que no conviene duplicar.
 *
 * Se enseñan frente y espalda a la vez: un ejercicio puede trabajar un músculo
 * de cada lado (una dominada, sin ir más lejos), y alternar con un botón
 * escondería justo la mitad que se quiere ver.
 */
@Component({
  selector: 'app-silueta-musculos',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-2 gap-2" role="img" [attr.aria-label]="descripcion">
      <div *ngFor="let vista of vistas" class="flex flex-col items-center">
        <svg [attr.viewBox]="vista.caja" class="block h-auto w-full" aria-hidden="true">
          <!-- Contorno, cabeza, manos y pies: nunca se colorean. -->
          <path *ngFor="let d of vista.estructura" [attr.d]="d" [attr.fill]="TINTA"></path>

          <path *ngFor="let p of vista.musculos" [attr.d]="p.d" [attr.fill]="color(p.g)"></path>
        </svg>
        <span class="mt-1 text-2xs text-faint">{{ vista.nombre }}</span>
      </div>
    </div>
  `
})
export class SiluetaMusculos {

  /** Gris del contorno. Igual que en el mapa de calor. */
  readonly TINTA = 'rgb(var(--surface-alto))';

  @Input() principal: string | null = null;
  @Input() secundarios: string[] = [];
  @Input() descripcion = 'Músculos que trabaja este ejercicio';

  readonly vistas = [
    { nombre: 'Frente', caja: VISTA_FRENTE, estructura: ESTRUCTURA_FRENTE, musculos: MUSCULOS_FRENTE },
    { nombre: 'Espalda', caja: VISTA_ESPALDA, estructura: ESTRUCTURA_ESPALDA, musculos: MUSCULOS_ESPALDA }
  ];

  color(grupo: string): string {
    if (grupo === this.principal) return 'rgb(var(--accent))';
    // Acero al completo: a 0.55 sobre fondo oscuro no se distinguia del resto
    // del cuerpo, que es justo lo que hay que distinguir.
    if (this.secundarios.includes(grupo)) return 'rgb(var(--steel))';
    // El resto, apenas por encima del contorno: presente pero sin llamar.
    return 'rgb(var(--surface-alto))';
  }
}
