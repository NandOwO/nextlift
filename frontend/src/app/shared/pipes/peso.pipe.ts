import { Pipe, PipeTransform, inject } from '@angular/core';
import { UnitsService } from '../../core/services/units.service';

/**
 * Kilos guardados → lo que se enseña.
 *
 * `{{ 80 | peso }}` da "80 kg" o "176.4 lb" según lo que tenga elegido la
 * persona. Con `:false` devuelve solo el número, para cuando la unidad ya está
 * escrita al lado.
 *
 * Es impuro a propósito: el sistema de unidades vive en una señal y puede
 * cambiar sin que cambie el número de entrada. Un pipe puro cachearía por
 * entrada y seguiría enseñando kilos después de cambiar a libras. El coste es
 * dos multiplicaciones por celda, y a cambio no hay ninguna pantalla que se
 * quede con la unidad anterior.
 */
@Pipe({ name: 'peso', standalone: true, pure: false })
export class PesoPipe implements PipeTransform {

  private unidades = inject(UnitsService);

  transform(kg: number | null | undefined, conUnidad = true): string {
    if (conUnidad) return this.unidades.pesoConUnidad(kg);
    const v = this.unidades.peso(kg);
    return v === null ? '—' : String(v);
  }
}

/** Igual pero para alturas: centímetros guardados → cm o pulgadas. */
@Pipe({ name: 'altura', standalone: true, pure: false })
export class AlturaPipe implements PipeTransform {

  private unidades = inject(UnitsService);

  transform(cm: number | null | undefined, conUnidad = true): string {
    const v = this.unidades.altura(cm);
    if (v === null) return '—';
    return conUnidad ? `${v} ${this.unidades.unidadAltura()}` : String(v);
  }
}
