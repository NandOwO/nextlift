import { Injectable, NgZone, computed, inject, signal } from '@angular/core';
import { PreferencesService } from './preferences.service';

/**
 * Temporizador de descanso que sobrevive a que se bloquee el móvil.
 *
 * El anterior restaba un segundo cada segundo con un `interval(1000)`. Eso falla
 * exactamente cuando hace falta: al apagar la pantalla o cambiar de app, el
 * navegador estrangula los temporizadores a uno por minuto o los para del todo,
 * así que el descanso se quedaba congelado y al volver marcaba de menos.
 *
 * Aquí se guarda el INSTANTE en el que termina y lo que queda se calcula
 * restando contra el reloj. El intervalo solo sirve para repintar: aunque se
 * salte diez ticks, la cuenta sigue siendo correcta.
 */
@Injectable({ providedIn: 'root' })
export class RestTimerService {

  private zone = inject(NgZone);
  private prefs = inject(PreferencesService);

  /** Momento en el que acaba el descanso. Null si no hay ninguno en marcha. */
  private finEn = signal<number | null>(null);

  /** Duración con la que se inició, para poder pintar el progreso. */
  private duracion = signal(0);

  private ticker?: ReturnType<typeof setInterval>;
  private notificado = false;

  /** Segundos que quedan. 0 si no hay descanso activo. */
  readonly restante = signal(0);

  readonly activo = computed(() => this.finEn() !== null);

  /** De 0 a 1, para el anillo de progreso. */
  readonly progreso = computed(() => {
    const total = this.duracion();
    if (!total) return 0;
    return Math.min(1, Math.max(0, 1 - this.restante() / total));
  });

  /** Arranca un descanso de `segundos`. Reemplaza al anterior si lo hubiera. */
  iniciar(segundos: number): void {
    this.parar();
    if (segundos <= 0) return;

    this.duracion.set(segundos);
    this.finEn.set(Date.now() + segundos * 1000);
    this.notificado = false;
    this.refrescar();

    // Fuera de la zona de Angular: un tick por segundo durante una hora de
    // gimnasio dispararía detección de cambios en todo el árbol 3.600 veces.
    // Solo se vuelve a entrar cuando cambia el valor que se pinta.
    this.zone.runOutsideAngular(() => {
      this.ticker = setInterval(() => this.zone.run(() => this.refrescar()), 500);
    });

    void this.mantenerPantallaEncendida();
  }

  /** Suma o resta tiempo al descanso en curso. */
  ajustar(segundos: number): void {
    const fin = this.finEn();
    if (fin === null) return;

    const nuevoFin = Math.max(Date.now(), fin + segundos * 1000);
    this.finEn.set(nuevoFin);
    this.duracion.update(d => Math.max(1, d + segundos));
    this.refrescar();
  }

  /** Termina el descanso antes de tiempo. */
  saltar(): void {
    this.parar();
  }

  parar(): void {
    clearInterval(this.ticker);
    this.ticker = undefined;
    this.finEn.set(null);
    this.restante.set(0);
    this.duracion.set(0);
    this.soltarPantalla();
  }

  /** Pide permiso de avisos. Se llama desde un gesto del usuario, no al arrancar. */
  async pedirPermisoAviso(): Promise<boolean> {
    if (typeof Notification === 'undefined') return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    return (await Notification.requestPermission()) === 'granted';
  }

  // ---------------------------------------------------------------

  private refrescar(): void {
    const fin = this.finEn();
    if (fin === null) return;

    const quedan = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    this.restante.set(quedan);

    if (quedan === 0 && !this.notificado) {
      this.notificado = true;
      this.avisar();
      this.parar();
    }
  }

  /**
   * Aviso al terminar. Vibración si la app está delante, notificación si está
   * detrás — que es el caso que importa: el móvil en el bolsillo o bloqueado.
   */
  private avisar(): void {
    const p = this.prefs.valor;

    if (p.vibrar && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([120, 60, 120]);
    }

    if (!p.avisarDescanso || typeof Notification === 'undefined') return;
    if (Notification.permission !== 'granted') return;
    // Si la app está visible, el propio temporizador ya se ve: una notificación
    // encima sería ruido.
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') return;

    try {
      new Notification('Descanso terminado', {
        body: 'Toca la siguiente serie.',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: 'nexlift-descanso',
        requireInteraction: false
      });
    } catch {
      // Algunos navegadores solo permiten notificaciones desde un service
      // worker. Al empaquetar con Capacitor esto pasa a notificaciones
      // locales nativas, que sí llegan con la pantalla apagada.
    }
  }

  // --- Pantalla encendida ---------------------------------------

  private wakeLock: WakeLockSentinel | null = null;

  private async mantenerPantallaEncendida(): Promise<void> {
    if (!this.prefs.valor.mantenerPantalla) return;
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

    try {
      this.wakeLock = await navigator.wakeLock.request('screen');
    } catch {
      // Se deniega si la pestaña no está visible o si el sistema está en ahorro
      // de batería. No es un error que deba interrumpir el entrenamiento.
    }
  }

  private soltarPantalla(): void {
    this.wakeLock?.release().catch(() => { /* ya liberado */ });
    this.wakeLock = null;
  }
}
