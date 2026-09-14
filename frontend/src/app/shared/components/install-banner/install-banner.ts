import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InstallService } from '../../../core/services/install.service';
import { NotificationService } from '../../../core/services/notification.service';

/**
 * Invitación a instalar la app, para quien la usa desde el navegador del móvil.
 *
 * Es una tarjeta más del panel, no un banner flotante: no tapa nada y se
 * puede ignorar. Y no sale a la primera; ver InstallService para las reglas.
 *
 * En Android el botón instala directamente. En iPhone no hay forma de hacerlo
 * desde la web, así que se enseñan los dos toques que hacen falta.
 */
@Component({
  selector: 'app-install-banner',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *ngIf="instalar.ofrecerAviso()" class="aviso card relative overflow-hidden border-accent/30">
      <!-- Un brillo de fondo para que no parezca una tarjeta de datos más. -->
      <span class="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-accent/15 blur-2xl"
            aria-hidden="true"></span>

      <button type="button" (click)="cerrar()" aria-label="No mostrar más"
              class="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border-0
                     bg-transparent text-subtle cursor-pointer transition-colors hover:text-text-primary">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
             stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>

      <div class="flex items-start gap-3.5 pr-8">
        <img src="/icons/icon-192.png" alt="" width="44" height="44"
             class="h-11 w-11 shrink-0 rounded-xl shadow-lg" aria-hidden="true">
        <div class="min-w-0">
          <p class="m-0 font-display text-xl tracking-wide text-text-primary">Llévala en el móvil</p>
          <p class="m-0 mt-0.5 text-sm text-muted">
            Como una app: con su icono, a pantalla completa y funciona sin cobertura en el gimnasio.
            Sin pasar por ninguna tienda.
          </p>
        </div>
      </div>

      <!-- Android: un toque. -->
      <button *ngIf="instalar.conPromptNativo()" type="button" (click)="instalarAhora()"
              [disabled]="ocupado()"
              class="btn-primary mt-4 w-full py-3 text-sm disabled:opacity-60">
        {{ ocupado() ? 'Abriendo…' : 'Instalar' }}
      </button>

      <!-- iPhone: no hay botón posible, se explica el camino. -->
      <ol *ngIf="!instalar.conPromptNativo() && instalar.esIos"
          class="m-0 mt-4 flex list-none flex-col gap-2 p-0 text-sm text-text-primary">
        <li class="flex items-center gap-2.5">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 font-display text-accent">1</span>
          Toca <strong class="font-semibold">Compartir</strong>
          <svg class="h-4 w-4 text-subtle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/></svg>
          en la barra de Safari
        </li>
        <li class="flex items-center gap-2.5">
          <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 font-display text-accent">2</span>
          Elige <strong class="font-semibold">Añadir a pantalla de inicio</strong>
        </li>
      </ol>
    </section>
  `,
  styles: [`
    .aviso { animation: entrar 400ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
    @keyframes entrar { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) { .aviso { animation: none; } }
  `]
})
export class InstallBanner {

  instalar = inject(InstallService);
  private notificaciones = inject(NotificationService);
  ocupado = signal(false);

  async instalarAhora(): Promise<void> {
    this.ocupado.set(true);
    try {
      const ok = await this.instalar.instalar();
      if (ok) this.notificaciones.exito('Ya la tienes en la pantalla de inicio.');
    } finally {
      this.ocupado.set(false);
    }
  }

  cerrar(): void {
    this.instalar.descartar();
  }
}
