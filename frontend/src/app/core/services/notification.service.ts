import { Injectable, inject } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';

/**
 * Avisos y confirmaciones de la aplicación.
 *
 * Sustituye a las llamadas a `alert()` y `confirm()` del navegador, que
 * bloqueaban el hilo, no se podían estilar, mostraban el dominio de la web y
 * en una app empaquetada con Capacitor tienen un aspecto claramente ajeno.
 *
 * Envuelve MessageService y ConfirmationService de PrimeNG para que los
 * componentes no dependan de la librería: si algún día se cambia, solo hay que
 * tocar este archivo.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {

  private messages = inject(MessageService);
  private confirmation = inject(ConfirmationService);

  /** Confirmación de una acción normal. */
  exito(detalle: string, resumen = 'Hecho'): void {
    this.messages.add({ severity: 'success', summary: resumen, detail: detalle, life: 3000 });
  }

  /** Información que no requiere acción. */
  info(detalle: string, resumen = 'Aviso'): void {
    this.messages.add({ severity: 'info', summary: resumen, detail: detalle, life: 4000 });
  }

  /** Algo que el usuario debería revisar, pero que no ha impedido la acción. */
  aviso(detalle: string, resumen = 'Atención'): void {
    this.messages.add({ severity: 'warn', summary: resumen, detail: detalle, life: 5000 });
  }

  /**
   * Algo ha fallado. Vida más larga que el resto: un error que desaparece antes
   * de que dé tiempo a leerlo no sirve de nada.
   */
  error(detalle: string, resumen = 'No se ha podido completar'): void {
    this.messages.add({ severity: 'error', summary: resumen, detail: detalle, life: 7000 });
  }

  /**
   * Pide confirmación antes de una acción. Devuelve una promesa que resuelve a
   * `true` si el usuario acepta, para poder escribir:
   *
   * ```ts
   * if (!await this.notificaciones.confirmar({ ... })) return;
   * ```
   *
   * que es la traducción directa del `if (!confirm(...)) return;` que había.
   */
  confirmar(opciones: {
    mensaje: string;
    titulo?: string;
    aceptar?: string;
    cancelar?: string;
    /** Marca la acción como destructiva (borrar, descartar cambios). */
    peligrosa?: boolean;
  }): Promise<boolean> {
    return new Promise(resolve => {
      this.confirmation.confirm({
        header: opciones.titulo ?? '¿Seguro?',
        message: opciones.mensaje,
        acceptLabel: opciones.aceptar ?? 'Sí, continuar',
        rejectLabel: opciones.cancelar ?? 'Cancelar',
        acceptButtonStyleClass: opciones.peligrosa
          ? 'p-button-danger p-button-sm'
          : 'p-button-sm',
        rejectButtonStyleClass: 'p-button-text p-button-sm',
        // PrimeNG llama a reject() también al cerrar con Escape, con la X o
        // tocando fuera, así que la promesa siempre acaba resolviéndose.
        accept: () => resolve(true),
        reject: () => resolve(false),
        closeOnEscape: true,
        dismissableMask: true,
        // En una acción destructiva el foco empieza en "Cancelar": pulsar Enter
        // sin leer no debe borrar nada.
        defaultFocus: opciones.peligrosa ? 'reject' : 'accept'
      });
    });
  }
}
