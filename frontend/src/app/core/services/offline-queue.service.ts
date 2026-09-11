import { Injectable, computed, signal } from '@angular/core';
import { LogSetRequest } from '../../shared/models/workout.model';

/** Una serie registrada sin conexión, esperando a que haya red. */
export interface SeriePendiente {
  /** Generado en el móvil. El servidor lo usa para no duplicarla al reenviarla. */
  clientId: string;
  sessionId: string;
  datos: LogSetRequest;
  /** Cuándo se hizo de verdad, no cuándo se sincronizó. */
  registradaEn: string;
  intentos: number;
}

/**
 * Cola de series pendientes de enviar.
 *
 * Los gimnasios son sótanos. Sin esto, un corte de cobertura a mitad de sesión
 * se lleva por delante lo que llevas registrado, que es justo lo que hace que
 * la gente abandone una app de entrenamiento.
 *
 * Se guarda en localStorage y no en IndexedDB a propósito: una serie ocupa unos
 * 150 bytes y una sesión larga son 30, así que ni el peor caso se acerca al
 * límite. A cambio, la escritura es síncrona y no hay estados intermedios que
 * puedan perderse si la app se cierra de golpe — que es exactamente el momento
 * en el que esto tiene que funcionar.
 */
@Injectable({ providedIn: 'root' })
export class OfflineQueueService {

  private static readonly CLAVE = 'nexlift.cola.series.v1';

  /** Tope de seguridad: si se llega aquí, algo va muy mal y no queremos llenar el disco. */
  private static readonly MAXIMO = 500;

  private readonly cola = signal<SeriePendiente[]>(this.leer());

  /** Cuántas series esperan a subir. Lo pinta la interfaz. */
  readonly pendientes = computed(() => this.cola().length);

  readonly items = this.cola.asReadonly();

  /** Encola una serie y devuelve su registro, ya con el clientId asignado. */
  encolar(sessionId: string, datos: LogSetRequest, clientId: string): SeriePendiente {
    const entrada: SeriePendiente = {
      clientId,
      sessionId,
      datos,
      registradaEn: new Date().toISOString(),
      intentos: 0
    };

    const siguiente = [...this.cola(), entrada].slice(-OfflineQueueService.MAXIMO);
    this.guardar(siguiente);
    return entrada;
  }

  /** Quita una serie ya confirmada por el servidor. */
  confirmar(clientId: string): void {
    this.guardar(this.cola().filter(s => s.clientId !== clientId));
  }

  /** Anota un intento fallido, para poder descartar lo que nunca va a entrar. */
  marcarIntento(clientId: string): void {
    this.guardar(this.cola().map(s =>
      s.clientId === clientId ? { ...s, intentos: s.intentos + 1 } : s));
  }

  /**
   * Descarta las series que han fallado demasiadas veces por un motivo que no
   * es de red (una sesión borrada, por ejemplo). Reintentar eternamente algo que
   * el servidor rechaza deja la cola atascada y bloquea a las que sí entrarían.
   */
  descartarIrrecuperables(maxIntentos = 5): SeriePendiente[] {
    const descartadas = this.cola().filter(s => s.intentos >= maxIntentos);
    if (descartadas.length) {
      this.guardar(this.cola().filter(s => s.intentos < maxIntentos));
    }
    return descartadas;
  }

  vaciar(): void {
    this.guardar([]);
  }

  // ---------------------------------------------------------------

  private leer(): SeriePendiente[] {
    try {
      const crudo = localStorage.getItem(OfflineQueueService.CLAVE);
      const datos = crudo ? JSON.parse(crudo) : [];
      return Array.isArray(datos) ? datos : [];
    } catch {
      // Almacenamiento bloqueado (navegación privada) o JSON corrupto: se
      // empieza de cero antes que dejar la app sin arrancar.
      return [];
    }
  }

  private guardar(items: SeriePendiente[]): void {
    this.cola.set(items);
    try {
      localStorage.setItem(OfflineQueueService.CLAVE, JSON.stringify(items));
    } catch {
      // Sin almacenamiento la cola vive solo en memoria: peor que nada, pero
      // sigue cubriendo el caso normal de perder cobertura a mitad de serie.
    }
  }
}
