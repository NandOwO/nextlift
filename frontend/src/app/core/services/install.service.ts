import { Injectable, NgZone, computed, inject, signal } from '@angular/core';

const CLAVE_VISITAS = 'nexlift.instalar.visitas';
const CLAVE_DESCARTADO = 'nexlift.instalar.descartado';

/** El evento que Chrome/Edge lanzan en Android cuando la app cumple para instalarse. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Sabe si la app se puede instalar en este dispositivo y cómo.
 *
 * Tres situaciones distintas y una sola señal para la interfaz:
 *
 * - Ya está instalada (se abrió desde el icono): `display-mode: standalone`.
 *   No se ofrece nada.
 * - Android con Chrome/Edge: el navegador dispara `beforeinstallprompt`; se
 *   guarda y el botón lo relanza. Un toque y está.
 * - iPhone: Safari no tiene ese evento. Solo se puede explicar el camino
 *   (Compartir → Añadir a pantalla de inicio).
 *
 * Y no se ofrece a la primera: a quien acaba de registrarse no se le pide
 * que instale nada. A partir de la tercera visita, y si se descarta, no
 * vuelve a salir en un mes.
 */
@Injectable({ providedIn: 'root' })
export class InstallService {

  private zone = inject(NgZone);

  private eventoInstalar: BeforeInstallPromptEvent | null = null;

  /** Android: hay evento nativo y el botón instala directamente. */
  readonly conPromptNativo = signal(false);
  readonly instalada = signal(this.enModoApp());
  readonly esIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as any).MSStream;
  readonly esMovil = /android|iphone|ipad|ipod/i.test(navigator.userAgent);

  /** El aviso de Inicio: móvil, no instalada, no descartada hace poco, y no en la primera visita. */
  readonly ofrecerAviso = computed(() =>
    this.esMovil && !this.instalada() && !this.descartado() && this.visitas() >= 3
    && (this.conPromptNativo() || this.esIos)
  );

  /** La entrada de Ajustes: siempre que no esté instalada y haya algo que explicar. */
  readonly ofrecerEnAjustes = computed(() =>
    !this.instalada() && (this.conPromptNativo() || this.esIos)
  );

  private visitas = signal(0);
  private descartado = signal(this.descartadoHacePoco());

  constructor() {
    this.contarVisita();

    window.addEventListener('beforeinstallprompt', (e: Event) => {
      // Chrome enseñaría su propia barrita; se aplaza para hacerlo desde la app.
      e.preventDefault();
      this.zone.run(() => {
        this.eventoInstalar = e as BeforeInstallPromptEvent;
        this.conPromptNativo.set(true);
      });
    });

    window.addEventListener('appinstalled', () => {
      this.zone.run(() => {
        this.instalada.set(true);
        this.eventoInstalar = null;
      });
    });
  }

  /** Lanza el diálogo nativo. Devuelve si se aceptó. Solo tiene sentido en Android. */
  async instalar(): Promise<boolean> {
    if (!this.eventoInstalar) return false;
    await this.eventoInstalar.prompt();
    const { outcome } = await this.eventoInstalar.userChoice;
    // El evento solo vale una vez; si se rechaza, Chrome lo vuelve a lanzar más tarde.
    this.eventoInstalar = null;
    this.conPromptNativo.set(false);
    return outcome === 'accepted';
  }

  descartar(): void {
    try { localStorage.setItem(CLAVE_DESCARTADO, String(Date.now())); } catch { /* nada */ }
    this.descartado.set(true);
  }

  private descartadoHacePoco(): boolean {
    try {
      const cuando = Number(localStorage.getItem(CLAVE_DESCARTADO) ?? 0);
      return cuando > 0 && Date.now() - cuando < 30 * 24 * 3600 * 1000;
    } catch { return false; }
  }

  private contarVisita(): void {
    try {
      const n = Number(localStorage.getItem(CLAVE_VISITAS) ?? 0) + 1;
      localStorage.setItem(CLAVE_VISITAS, String(n));
      this.visitas.set(n);
    } catch { this.visitas.set(0); }
  }

  private enModoApp(): boolean {
    return window.matchMedia?.('(display-mode: standalone)').matches
        || (navigator as any).standalone === true;   // Safari iOS
  }
}
