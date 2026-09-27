import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { PreferencesService } from '../../core/services/preferences.service';
import { RestTimerService } from '../../core/services/rest-timer.service';
import { NotificationService } from '../../core/services/notification.service';
import { TourService } from '../../core/services/tour.service';
import { InstallService } from '../../core/services/install.service';

/**
 * Ajustes del entrenamiento.
 *
 * Todo lo de aquí afecta a cómo se comporta la app durante la sesión y vive en
 * este dispositivo: mantener la pantalla encendida tiene sentido en el móvil que
 * llevas al gimnasio y ninguno en el portátil.
 */
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas">
      <header class="sticky top-0 z-40 border-b border-border-custom bg-canvas/95 backdrop-blur"
              style="padding-top: env(safe-area-inset-top, 0px);">
        <div class="screen flex items-center gap-3 py-4">
          <a routerLink="/perfil" aria-label="Volver al perfil" class="btn-icon no-underline">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/>
            </svg>
          </a>
          <h1 class="m-0 text-xl font-black tracking-tight text-text-primary">Ajustes</h1>
        </div>
      </header>

      <main class="screen py-6 flex flex-col gap-6">

        <section class="flex flex-col gap-3">
          <h2 class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">
            Durante el entrenamiento
          </h2>

          <div class="card flex flex-col gap-1 p-0 overflow-hidden">
            <button *ngFor="let a of ajustes; let ultimo = last"
                    type="button"
                    (click)="alternar(a.clave)"
                    class="flex w-full items-start gap-4 border-0 bg-transparent px-4 py-4 text-left cursor-pointer transition-colors hover:bg-canvas/40"
                    [class.border-b]="!ultimo"
                    [class.border-border-custom]="!ultimo"
                    role="switch"
                    [attr.aria-checked]="prefs.preferencias()[a.clave]">

              <span class="min-w-0 flex-1">
                <span class="block font-bold text-text-primary">{{ a.titulo }}</span>
                <span class="mt-0.5 block text-sm text-subtle">{{ a.descripcion }}</span>
              </span>

              <!-- Interruptor -->
              <span class="mt-0.5 flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200"
                    [class.bg-accent]="prefs.preferencias()[a.clave]"
                    [class.bg-border-custom]="!prefs.preferencias()[a.clave]"
                    aria-hidden="true">
                <span class="h-5 w-5 rounded-full bg-white shadow-card transition-transform duration-200"
                      [class.translate-x-5]="prefs.preferencias()[a.clave]"></span>
              </span>
            </button>
          </div>

          <p *ngIf="prefs.preferencias().avisarDescanso && !permisoConcedido"
             class="m-0 rounded-xl border border-border-custom bg-surface/50 px-4 py-3 text-sm text-muted">
            Para avisarte con la app en segundo plano hace falta tu permiso.
            <button type="button" (click)="pedirPermiso()"
                    class="ml-1 border-0 bg-transparent p-0 font-semibold text-accent underline cursor-pointer">
              Dar permiso
            </button>
          </p>
        </section>

        <section class="flex flex-col gap-3">
          <h2 class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">La app</h2>

          <!-- Solo si se puede instalar desde aquí y no está ya instalada. -->
          <button *ngIf="instalar.ofrecerEnAjustes()" type="button" (click)="instalarApp()"
                  class="card flex w-full items-center gap-4 border-0 text-left cursor-pointer transition-colors hover:bg-canvas/40">
            <span class="min-w-0 flex-1">
              <span class="block font-bold text-text-primary">Instalar la app en el móvil</span>
              <span class="mt-0.5 block text-sm text-subtle">
                {{ instalar.conPromptNativo()
                  ? 'Con su icono, a pantalla completa y sin cobertura. Sin pasar por la tienda.'
                  : 'En Safari: Compartir → Añadir a pantalla de inicio.' }}
              </span>
            </span>
            <svg class="h-5 w-5 shrink-0 text-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>
            </svg>
          </button>

          <button type="button" (click)="verGuia()"
                  class="card flex w-full items-center gap-4 border-0 text-left cursor-pointer transition-colors hover:bg-canvas/40">
            <span class="min-w-0 flex-1">
              <span class="block font-bold text-text-primary">Ver la guía de la app</span>
              <span class="mt-0.5 block text-sm text-subtle">
                El recorrido por la app que aparece al empezar: te lleva pantalla por pantalla. Puedes repetirlo cuando quieras.
              </span>
            </span>
            <svg class="h-5 w-5 shrink-0 text-subtle" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/>
            </svg>
          </button>
        </section>

        <section class="flex flex-col gap-3">
          <h2 class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">Cuenta</h2>
          <div class="card">
            <button type="button" (click)="restaurar()"
                    class="border-0 bg-transparent p-0 text-sm font-semibold text-accent cursor-pointer">
              Restaurar ajustes por defecto
            </button>
          </div>
        </section>

        <nav class="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm" aria-label="Enlaces legales">
          <a routerLink="/privacidad" class="text-subtle no-underline transition-colors hover:text-accent">Privacidad</a>
          <a routerLink="/terminos" class="text-subtle no-underline transition-colors hover:text-accent">Términos</a>
          <a routerLink="/contacto" class="text-subtle no-underline transition-colors hover:text-accent">Contacto</a>
        </nav>
      </main>
    </div>
  `
})
export class Settings {

  prefs = inject(PreferencesService);
  private rest = inject(RestTimerService);
  private guia = inject(TourService);
  instalar = inject(InstallService);

  async instalarApp(): Promise<void> {
    if (!this.instalar.conPromptNativo()) return;   // en iOS el texto ya explica el camino
    await this.instalar.instalar();
  }
  private router = inject(Router);
  private notificaciones = inject(NotificationService);

  permisoConcedido = typeof Notification !== 'undefined' && Notification.permission === 'granted';

  ajustes = [
    {
      clave: 'modoFoco' as const,
      titulo: 'Modo foco',
      descripcion: 'Empieza el entrenamiento con un ejercicio a la vez, en vez de la lista completa. Para usar el móvil apoyado, de pie.'
    },
    {
      clave: 'avisarDescanso' as const,
      titulo: 'Avisar al terminar el descanso',
      descripcion: 'Te llega una notificación aunque tengas el móvil en el bolsillo o en otra app.'
    },
    {
      clave: 'vibrar' as const,
      titulo: 'Vibración',
      descripcion: 'Al completar una serie y al acabar el descanso. En un gimnasio con ruido es lo único que se nota.'
    },
    {
      clave: 'mantenerPantalla' as const,
      titulo: 'No apagar la pantalla',
      descripcion: 'Mientras dura el descanso, para no tener que desbloquear entre serie y serie.'
    }
  ];

  async alternar(clave: 'modoFoco' | 'avisarDescanso' | 'vibrar' | 'mantenerPantalla') {
    const activando = !this.prefs.preferencias()[clave];
    this.prefs.alternar(clave);

    // El permiso se pide justo al activar el aviso, que es cuando la petición
    // tiene sentido para el usuario. Pedirlo al abrir la app es lo que hace que
    // la gente lo deniegue sin leer.
    if (clave === 'avisarDescanso' && activando) {
      await this.pedirPermiso();
    }
  }

  async pedirPermiso() {
    const ok = await this.rest.pedirPermisoAviso();
    this.permisoConcedido = ok;
    if (!ok) {
      this.notificaciones.aviso(
        'Sin permiso solo podremos avisarte con la app abierta. Puedes cambiarlo en los ajustes del navegador.',
        'Avisos bloqueados');
    }
  }

  /**
   * La guía señala las pestañas, y desde Ajustes no se ven: hay que volver al
   * panel antes de lanzarla o el primer paso apuntaría al vacío.
   */
  verGuia() {
    this.router.navigate(['/dashboard']).then(() => {
      setTimeout(() => this.guia.reiniciar(), 400);
    });
  }

  restaurar() {
    this.prefs.restaurar();
    this.notificaciones.exito('Ajustes restaurados.');
  }
}
