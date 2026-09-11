import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type SistemaUnidades = 'metrico' | 'imperial';

const CLAVE = 'nexlift.unidades';

/**
 * Kilos o libras, centímetros o pulgadas.
 *
 * La regla que sostiene todo esto: **lo que se guarda es siempre métrico**. El
 * sistema elegido solo cambia cómo se enseña y cómo se interpreta lo que
 * escribes. Guardar en la unidad del momento haría imposible leer un historial
 * de alguien que cambió de sistema a mitad: no habría forma de saber si aquel
 * "80" de marzo eran kilos o libras.
 *
 * Por eso todo pasa por aquí: `mostrar()` al pintar, `aMetrico()` al guardar.
 */
@Injectable({ providedIn: 'root' })
export class UnitsService {

  private http = inject(HttpClient);

  readonly sistema = signal<SistemaUnidades>(this.leerGuardado());

  readonly esImperial = computed(() => this.sistema() === 'imperial');
  readonly unidadPeso = computed(() => this.esImperial() ? 'lb' : 'kg');
  readonly unidadAltura = computed(() => this.esImperial() ? 'in' : 'cm');

  private static readonly LB_POR_KG = 2.2046226218;
  private static readonly IN_POR_CM = 0.3937007874;

  // -----------------------------------------------------------------
  // Peso
  // -----------------------------------------------------------------

  /** De kilos guardados al número que se enseña. */
  peso(kg: number | null | undefined): number | null {
    if (kg === null || kg === undefined || isNaN(kg)) return null;
    return this.esImperial()
      ? this.redondear(kg * UnitsService.LB_POR_KG)
      : this.redondear(kg);
  }

  /** Del número que escribe la persona a los kilos que se guardan. */
  pesoAMetrico(valor: number | null | undefined): number | null {
    if (valor === null || valor === undefined || isNaN(valor)) return null;
    return this.esImperial()
      ? this.redondear(valor / UnitsService.LB_POR_KG)
      : this.redondear(valor);
  }

  /**
   * Salto de las flechas del campo de peso de una serie.
   *
   * Es el disco más pequeño que hay en un gimnasio normal, por dos: 1.25 kg a
   * cada lado de la barra son 2.5 kg, y 0.5 cubre los microdiscos. En libras
   * el disco pequeño es de 2.5 lb, así que el salto es 5. Con 0.5 fijo, en
   * libras había que pulsar diez veces para subir un disco.
   */
  pasoPeso(): number {
    return this.esImperial() ? 5 : 0.5;
  }

  /** "80 kg" o "176.4 lb", ya formateado. */
  pesoConUnidad(kg: number | null | undefined, decimales = 1): string {
    const v = this.peso(kg);
    if (v === null) return '—';
    return `${this.limpio(v, decimales)} ${this.unidadPeso()}`;
  }

  /**
   * Volumen de entrenamiento (kilos x repeticiones), ya formateado.
   *
   * En metrico se pasa a toneladas en cuanto supera los mil kilos: "36.5 t" se
   * lee de un vistazo y "36500 kg" no. En libras no existe una unidad
   * equivalente que se use en el gimnasio —nadie habla de toneladas cortas al
   * levantar— asi que se queda en libras con separador de miles, que es como lo
   * escriben las apps del mundo anglosajon.
   */
  volumen(kg: number | null | undefined): string {
    if (kg === null || kg === undefined || isNaN(kg)) return '—';

    if (this.esImperial()) {
      const lb = Math.round(kg * UnitsService.LB_POR_KG);
      return `${this.conMiles(lb)} lb`;
    }

    return kg >= 1000
      ? `${(kg / 1000).toFixed(1)} t`
      : `${Math.round(kg)} kg`;
  }

  /** Solo el numero del volumen, para cuando la unidad va aparte. */
  volumenNumero(kg: number | null | undefined): string {
    const texto = this.volumen(kg);
    return texto.replace(/\s*(t|kg|lb)$/, '');
  }

  /** La unidad en la que se esta contando el volumen. */
  unidadVolumen(kg: number | null | undefined): string {
    if (this.esImperial()) return 'lb';
    return (kg ?? 0) >= 1000 ? 't' : 'kg';
  }

  // -----------------------------------------------------------------
  // Altura
  // -----------------------------------------------------------------

  altura(cm: number | null | undefined): number | null {
    if (cm === null || cm === undefined || isNaN(cm)) return null;
    return this.esImperial()
      ? this.redondear(cm * UnitsService.IN_POR_CM)
      : this.redondear(cm);
  }

  alturaAMetrico(valor: number | null | undefined): number | null {
    if (valor === null || valor === undefined || isNaN(valor)) return null;
    return this.esImperial()
      ? this.redondear(valor / UnitsService.IN_POR_CM)
      : this.redondear(valor);
  }

  // -----------------------------------------------------------------
  // Preferencia
  // -----------------------------------------------------------------

  /**
   * Fija el sistema y lo guarda en el servidor.
   *
   * Se aplica en pantalla al momento y la petición va detrás: si falla, lo peor
   * que pasa es que en el siguiente arranque vuelva al anterior, y mientras
   * tanto el almacenamiento local lo sostiene.
   */
  cambiar(sistema: SistemaUnidades): void {
    this.sistema.set(sistema);
    try {
      localStorage.setItem(CLAVE, sistema);
    } catch {
      // Modo privado o almacenamiento bloqueado: se pierde al recargar y ya.
    }
    // La base guarda "kg" | "lb": ese vocabulario viene de un CHECK que existe
    // en la tabla profiles desde el principio. Se traduce aqui, en el borde.
    this.http.put(`${environment.apiUrl}/profile/preferences`,
                  { unitPreference: this.aClave(sistema) }).subscribe({ error: () => {} });
  }

  /** Aplica lo que diga el perfil del servidor, que es la verdad. */
  aplicarDelPerfil(valor: string | null | undefined): void {
    const sistema: SistemaUnidades = (valor === 'lb' || valor === 'imperial') ? 'imperial' : 'metrico';
    this.sistema.set(sistema);
    try {
      localStorage.setItem(CLAVE, sistema);
    } catch { /* nada que hacer */ }
  }

  /** Como lo llama la base de datos. */
  aClave(sistema: SistemaUnidades = this.sistema()): 'kg' | 'lb' {
    return sistema === 'imperial' ? 'lb' : 'kg';
  }

  private leerGuardado(): SistemaUnidades {
    try {
      return localStorage.getItem(CLAVE) === 'imperial' ? 'imperial' : 'metrico';
    } catch {
      return 'metrico';
    }
  }

  /**
   * Miles separados por espacio, no por punto.
   *
   * `toLocaleString('es-ES')` daría "29.357", y el resto de la app escribe los
   * decimales con punto ("176.4 lb", "36.5 t"). El mismo carácter significaría
   * dos cosas en la misma pantalla: veintinueve mil en un sitio y veintinueve
   * coma tres en otro. Con espacio no hay forma de confundirlo.
   */
  private conMiles(n: number): string {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  /** Un decimal: en peso corporal y en barra, la décima es el límite útil. */
  private redondear(v: number): number {
    return Math.round(v * 10) / 10;
  }

  /** Sin decimales cuando son cero: "80 kg", no "80.0 kg". */
  private limpio(v: number, decimales: number): string {
    return Number.isInteger(v) ? String(v) : v.toFixed(decimales);
  }
}
