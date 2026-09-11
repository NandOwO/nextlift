import { Injectable, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LogSetRequest, SetLog } from '../../shared/models/workout.model';
import { ConnectivityService } from './connectivity.service';
import { OfflineQueueService, SeriePendiente } from './offline-queue.service';

/** Resultado de registrar una serie, mirado desde la pantalla. */
export interface ResultadoSerie {
  /** La respuesta del servidor, o una versión optimista si quedó encolada. */
  serie: SetLog;
  /** Si está esperando a que haya red. */
  pendiente: boolean;
}

/**
 * Registra series con conexión o sin ella, y las sincroniza cuando vuelve.
 *
 * La pantalla de entrenamiento no tiene que saber si hay red: llama a
 * {@link registrarSerie} y sigue. Si hay conexión va directo; si no, la serie se
 * guarda en el móvil y esta clase la sube en cuanto se puede.
 *
 * El servidor es idempotente gracias al `clientId`, así que reenviar una serie
 * que ya entró no la duplica. Eso permite reintentar sin miedo.
 */
@Injectable({ providedIn: 'root' })
export class OfflineSyncService {

  private http = inject(HttpClient);
  private cola = inject(OfflineQueueService);
  private conexion = inject(ConnectivityService);

  private apiUrl = `${environment.apiUrl}/workouts`;

  /** True mientras se está vaciando la cola. */
  readonly sincronizando = signal(false);

  /** Series subidas en la última sincronización, para poder avisar. */
  readonly ultimasSincronizadas = signal(0);

  readonly pendientes = this.cola.pendientes;

  constructor() {
    // Cuando vuelve la conexión se vacía la cola sola. El usuario no tiene que
    // acordarse de nada: sale del sótano, mira el móvil y ya está subido.
    effect(() => {
      if (this.conexion.enLinea() && this.cola.pendientes() > 0) {
        void this.sincronizar();
      }
    });
  }

  /**
   * Registra una serie. Devuelve siempre algo utilizable: si no hay red, una
   * versión optimista marcada como pendiente, para que la pantalla pueda seguir
   * adelante sin bloquear al usuario a mitad de entrenamiento.
   */
  async registrarSerie(sessionId: string, datos: LogSetRequest): Promise<ResultadoSerie> {
    const clientId = this.nuevoId();
    const cuerpo = { ...datos, clientId };

    if (!this.conexion.enLinea()) {
      this.cola.encolar(sessionId, datos, clientId);
      return { serie: this.optimista(cuerpo, clientId), pendiente: true };
    }

    try {
      const serie = await firstValueFrom(
        this.http.post<SetLog>(`${this.apiUrl}/${sessionId}/log`, cuerpo));
      this.conexion.marcarConConexion();
      return { serie, pendiente: false };
    } catch (error) {
      if (!ConnectivityService.esFalloDeRed(error)) {
        // El servidor ha respondido rechazando: encolarlo no arreglaría nada y
        // la pantalla debe poder enseñar el motivo.
        throw error;
      }
      this.conexion.marcarSinConexion();
      this.cola.encolar(sessionId, datos, clientId);
      return { serie: this.optimista(cuerpo, clientId), pendiente: true };
    }
  }

  /**
   * Vacía la cola en orden. Se para al primer fallo de red: si no hay conexión
   * para una, tampoco la habrá para las siguientes, y seguir solo gasta batería.
   */
  async sincronizar(): Promise<number> {
    if (this.sincronizando()) {
      return 0;
    }
    this.sincronizando.set(true);
    let subidas = 0;

    try {
      for (const item of [...this.cola.items()]) {
        const ok = await this.subir(item);
        if (ok) {
          subidas++;
          continue;
        }
        if (!this.conexion.enLinea()) {
          break;
        }
      }

      this.cola.descartarIrrecuperables();
      this.ultimasSincronizadas.set(subidas);
      return subidas;
    } finally {
      this.sincronizando.set(false);
    }
  }

  private async subir(item: SeriePendiente): Promise<boolean> {
    try {
      await firstValueFrom(this.http.post<SetLog>(
        `${this.apiUrl}/${item.sessionId}/log`,
        { ...item.datos, clientId: item.clientId }));
      this.cola.confirmar(item.clientId);
      this.conexion.marcarConConexion();
      return true;
    } catch (error) {
      if (ConnectivityService.esFalloDeRed(error)) {
        this.conexion.marcarSinConexion();
        return false;
      }
      // Rechazo del servidor: se cuenta el intento. Tras varios, se descarta
      // para que una serie imposible no atasque a las que sí entrarían.
      this.cola.marcarIntento(item.clientId);
      return false;
    }
  }

  /** Lo que la pantalla muestra hasta que el servidor confirme. */
  private optimista(datos: LogSetRequest & { clientId: string }, clientId: string): SetLog {
    return {
      clientId,
      exerciseId: datos.exerciseId,
      setNumber: datos.setNumber,
      weightKg: datos.weightKg,
      reps: datos.reps,
      rpe: datos.rpe,
      isWarmup: datos.isWarmup,
      loggedAt: new Date().toISOString(),
      // Sin servidor no se puede saber si es récord, y anunciarlo en falso sería
      // peor que no anunciarlo: se comprobará al sincronizar.
      personalRecord: false
    };
  }

  private nuevoId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }
    // Reserva para contextos sin crypto.randomUUID (http en red local, WebView antigua).
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }
}
