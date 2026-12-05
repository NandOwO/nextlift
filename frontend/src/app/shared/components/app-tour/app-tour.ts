import {
  AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component,
  HostListener, OnDestroy, effect, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TourService } from '../../../core/services/tour.service';
import { NotificationService } from '../../../core/services/notification.service';

/**
 * La guía de la app en pantalla.
 *
 * Recorta un hueco sobre el elemento del que habla en vez de dibujar una flecha:
 * la atención va donde hay luz, y así el paso señala el sitio real de la app y
 * no una copia dibujada que se desalinea en cuanto cambia el diseño.
 *
 * El recorte se hace con una sombra enorme sobre un div del tamaño del elemento,
 * que es la forma más barata de agujerear una capa oscura sin SVG ni máscaras.
 */
@Component({
  selector: 'app-tour',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngIf="guia.activo()"
         class="fixed inset-0 z-[300]"
         role="dialog"
         aria-modal="true"
         [attr.aria-label]="guia.pasoActual.titulo">

      <!-- Capa oscura. Con ancla se agujerea; sin ella cubre todo. -->
      <div class="foco absolute rounded-[1.75rem]"
           [style.top.px]="hueco.top"
           [style.left.px]="hueco.left"
           [style.width.px]="hueco.width"
           [style.height.px]="hueco.height"
           (click)="guia.siguiente()"></div>

      <div class="tarjeta absolute left-1/2 w-[min(22rem,92vw)] -translate-x-1/2 rounded-3xl
                  border border-border-custom bg-surface p-6 shadow-2xl"
           [class.centrada]="posicion === 'centro'"
           [style.top.px]="posicion === 'abajo' ? tarjetaTop : null"
           [style.bottom.px]="posicion === 'arriba' ? tarjetaBottom : null">

        <div class="mb-4 flex gap-1.5" aria-hidden="true">
          <span *ngFor="let p of guia.pasos; let i = index"
                class="h-1 flex-1 rounded-full transition-colors duration-300"
                [class.bg-accent]="i <= guia.paso()"
                [class.bg-border-custom]="i > guia.paso()"></span>
        </div>

        <h2 class="m-0 text-lg font-black text-text-primary">{{ guia.pasoActual.titulo }}</h2>
        <p class="m-0 mt-2 text-sm leading-relaxed text-subtle">{{ guia.pasoActual.texto }}</p>

        <div class="mt-6 flex items-center gap-3">
          <button *ngIf="!guia.esUltimo" type="button" (click)="saltar()"
                  class="border-0 bg-transparent p-0 text-sm font-semibold text-subtle cursor-pointer transition-colors hover:text-text-primary">
            Saltar
          </button>

          <span class="flex-1"></span>

          <button *ngIf="guia.paso() > 0" type="button" (click)="guia.anterior()"
                  class="rounded-xl border border-border-custom bg-transparent px-4 py-2.5 text-sm font-bold text-text-primary cursor-pointer transition-colors hover:bg-canvas">
            Atrás
          </button>

          <button type="button" (click)="guia.siguiente()"
                  class="rounded-xl border-0 bg-accent px-5 py-2.5 text-sm font-bold text-on-accent cursor-pointer transition-opacity hover:opacity-90">
            {{ guia.esUltimo ? 'Entendido' : 'Siguiente' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /*
     * El agujero: la sombra tapa toda la pantalla menos el rectángulo del
     * elemento. Se anima el tamaño y la posición, así que el foco se desliza de
     * un sitio a otro en vez de saltar.
     */
    .foco {
      /*
       * El anillo va primero para que se pinte por encima de la capa oscura.
       * Sin él el hueco casi no se distingue: la app ya es oscura, así que
       * "menos oscuro" no llega a leerse como "mira aquí".
       */
      box-shadow: 0 0 0 2px rgb(var(--accent)),
                  0 0 0 9999px rgb(0 0 0 / 0.72);
      transition: top 380ms cubic-bezier(0.22, 1, 0.36, 1),
                  left 380ms cubic-bezier(0.22, 1, 0.36, 1),
                  width 380ms cubic-bezier(0.22, 1, 0.36, 1),
                  height 380ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .tarjeta { animation: entrar 320ms cubic-bezier(0.16, 1, 0.3, 1); }
    .tarjeta.centrada { top: 50%; transform: translate(-50%, -50%); animation-name: entrarCentro; }
    @keyframes entrarCentro {
      from { opacity: 0; transform: translate(-50%, calc(-50% + 14px)); }
      to   { opacity: 1; transform: translate(-50%, -50%); }
    }
    @keyframes entrar {
      from { opacity: 0; transform: translate(-50%, 14px); }
      to   { opacity: 1; transform: translate(-50%, 0); }
    }

    @media (prefers-reduced-motion: reduce) {
      .foco { transition: none; }
      .tarjeta { animation: none; }
    }
  `]
})
export class AppTour implements AfterViewInit, OnDestroy {

  /**
   * Cuánto se espera a que aparezca el elemento de un paso. Dos segundos dan
   * de sobra para navegar y pintar; más sería quedarse mirando una pantalla
   * en blanco.
   */
  private static readonly ESPERA_MAXIMA = 2000;

  guia = inject(TourService);
  private notificaciones = inject(NotificationService);
  private cd = inject(ChangeDetectorRef);

  hueco = { top: 0, left: 0, width: 0, height: 0 };

  /**
   * Dónde va la tarjeta. Se aparta del elemento resaltado en vez de taparlo, y
   * en los pasos sin ancla (bienvenida y despedida) se queda en el centro.
   */
  posicion: 'arriba' | 'abajo' | 'centro' = 'centro';

  /** Separación de la tarjeta al borde correspondiente, ya calculada. */
  tarjetaTop = 0;
  tarjetaBottom = 0;

  /** Corta la búsqueda en curso al cambiar de paso. */
  private cancelarBusqueda?: () => void;

  constructor() {
    effect(() => {
      this.guia.paso();
      this.guia.activo();
      this.buscarYMedir();
    });
  }

  ngAfterViewInit() {
    this.buscarYMedir();
  }

  ngOnDestroy() {
    this.cancelarBusqueda?.();
  }

  @HostListener('window:resize')
  @HostListener('window:orientationchange')
  @HostListener('window:scroll')
  alMoverse() {
    this.medir();
  }

  /**
   * Coloca el foco sobre el elemento del paso.
   *
   * Puede haber dos elementos con la misma marca —la barra inferior en móvil y
   * la lateral en escritorio— así que se queda con el que de verdad ocupa
   * espacio; el otro está oculto y mide cero.
   */
  /**
   * Espera a que exista el elemento del paso y lo enfoca.
   *
   * Hace falta esperar porque ahora la guía cambia de pantalla: entre que se
   * pide la navegación y el componente de destino está en el DOM pasan varios
   * fotogramas, y alguna pantalla además pide datos al servidor antes de
   * pintar la tarjeta que se quiere señalar. Medir en el siguiente marco, como
   * se hacía, solo funcionaba cuando el elemento ya estaba ahí: la barra de
   * navegación, que es lo único que la guía sabía señalar.
   */
  private buscarYMedir() {
    this.cancelarBusqueda?.();

    const paso = this.guia.pasoActual;
    if (!this.guia.activo() || !paso) return;

    if (!paso.ancla) {
      this.centrar();
      return;
    }

    let cancelado = false;
    this.cancelarBusqueda = () => { cancelado = true; };

    const limite = performance.now() + AppTour.ESPERA_MAXIMA;

    const intentar = () => {
      if (cancelado) return;

      const el = this.anclaVisible(paso.ancla!);
      if (el) {
        this.traerALaVista(el);
        // Tras desplazar, las coordenadas cambian: se mide en el marco siguiente.
        requestAnimationFrame(() => { if (!cancelado) this.medir(); });
        return;
      }

      if (performance.now() < limite) {
        requestAnimationFrame(intentar);
        return;
      }

      // No ha aparecido. Lo que depende de los datos se salta; el resto se
      // explica en el centro, que al menos cuenta para qué sirve.
      if (paso.omitirSiFalta) this.guia.siguiente();
      else this.centrar();
    };

    requestAnimationFrame(intentar);
  }

  /**
   * El elemento del paso, si está visible.
   *
   * Puede haber dos con la misma marca —la barra inferior en móvil y la
   * lateral en escritorio— así que se queda con el que de verdad ocupa
   * espacio; el otro está oculto y mide cero.
   */
  private anclaVisible(ancla: string): HTMLElement | null {
    const candidatos = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-guia="${ancla}"]`));
    return candidatos.find(e => e.getBoundingClientRect().width > 0) ?? null;
  }

  /** Si el elemento queda fuera de la pantalla, se desplaza hasta él. */
  private traerALaVista(el: HTMLElement) {
    const r = el.getBoundingClientRect();
    const fuera = r.top < 80 || r.bottom > window.innerHeight - 80;
    // Sin animación: enfocar justo después de un desplazamiento suave mediría
    // una posición que todavía se está moviendo.
    if (fuera) el.scrollIntoView({ block: 'center', behavior: 'auto' });
  }

  private centrar() {
    this.hueco = { top: -20, left: -20, width: 0, height: 0 };
    this.posicion = 'centro';
    this.cd.markForCheck();
  }

  private medir() {
    const ancla = this.guia.pasoActual?.ancla;
    if (!ancla) {
      this.centrar();
      return;
    }

    const visible = this.anclaVisible(ancla);
    if (!visible) {
      this.centrar();
      return;
    }

    const r = visible.getBoundingClientRect();
    const margen = 8;
    this.hueco = {
      top: r.top - margen,
      left: r.left - margen,
      width: r.width + margen * 2,
      height: r.height + margen * 2
    };

    this.colocarTarjeta(r);
    this.cd.markForCheck();
  }

  /**
   * Coloca la tarjeta al lado del elemento, no encima.
   *
   * Antes iba a `12vh` o a `11rem` del fondo, dos posiciones fijas que no
   * sabían nada del elemento resaltado. Con algo alto en mitad de la pantalla
   * —la tarjeta del plan de hoy mide 315 px— las dos caían justo encima de lo
   * que se estaba señalando. Ahora se mide el hueco real a cada lado y se
   * elige el que da más sitio.
   */
  private colocarTarjeta(r: DOMRect) {
    const separacion = 16;
    // La barra inferior no es sitio libre aunque lo parezca.
    const reservaAbajo = 110;

    const huecoArriba = r.top - separacion;
    const huecoAbajo = window.innerHeight - reservaAbajo - (r.bottom + separacion);

    if (huecoAbajo >= huecoArriba) {
      this.posicion = 'abajo';
      this.tarjetaTop = Math.round(r.bottom + separacion);
    } else {
      this.posicion = 'arriba';
      this.tarjetaBottom = Math.round(window.innerHeight - r.top + separacion);
    }
  }

  saltar() {
    this.guia.terminar();
    this.notificaciones.aviso(
      'Puedes volver a verla cuando quieras en Perfil → Ajustes.',
      'Guía cerrada');
  }
}
