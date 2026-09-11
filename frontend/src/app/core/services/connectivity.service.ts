import { Injectable, NgZone, inject, signal } from '@angular/core';

/**
 * Si hay conexión de verdad, no solo si el sistema cree que la hay.
 *
 * `navigator.onLine` solo dice si hay interfaz de red levantada. En un gimnasio
 * sótano con wifi captiva o cobertura de una raya, el móvil se declara "en
 * línea" y ninguna petición llega. Por eso, además de escuchar los eventos del
 * navegador, se confirma con una petición real cuando algo falla.
 */
@Injectable({ providedIn: 'root' })
export class ConnectivityService {

  private zone = inject(NgZone);

  /** Estado observable por la interfaz. */
  readonly enLinea = signal<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  constructor() {
    if (typeof window === 'undefined') {
      return;
    }

    // Los eventos del navegador llegan fuera de la zona de Angular.
    window.addEventListener('online', () => this.zone.run(() => this.enLinea.set(true)));
    window.addEventListener('offline', () => this.zone.run(() => this.enLinea.set(false)));
  }

  /**
   * Marca que una petición ha fallado por red. Se llama desde el servicio de
   * sincronización cuando recibe un error de estado 0, que es como se manifiesta
   * un corte: no hay respuesta, así que no hay código HTTP.
   */
  marcarSinConexion(): void {
    this.enLinea.set(false);
  }

  marcarConConexion(): void {
    this.enLinea.set(true);
  }

  /** ¿Este error es un corte de red y no una respuesta del servidor? */
  static esFalloDeRed(error: unknown): boolean {
    return !!error && typeof error === 'object' && (error as { status?: number }).status === 0;
  }
}
