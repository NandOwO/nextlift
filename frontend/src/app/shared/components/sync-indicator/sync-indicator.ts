import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConnectivityService } from '../../../core/services/connectivity.service';
import { OfflineSyncService } from '../../../core/services/offline-sync.service';

/**
 * Estado de la conexión y de la cola de series.
 *
 * Existe por una razón concreta: sin conexión, la app sigue funcionando y eso
 * podría hacer creer que no está pasando nada raro. La persona necesita saber
 * que sus series están guardadas en el móvil y que subirán solas — si no, deja
 * de fiarse y acaba apuntándolas en otro sitio.
 *
 * Aparece solo cuando hay algo que decir y desaparece al terminar.
 */
@Component({
  selector: 'app-sync-indicator',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngIf="estado() as e"
         role="status"
         aria-live="polite"
         class="aviso fixed left-1/2 z-[210] max-w-[92vw] -translate-x-1/2 whitespace-nowrap
                rounded-full border px-4 py-2 text-sm font-medium shadow-card backdrop-blur"
         [class.border-accent]="e.tipo === 'sinConexion'"
         [class.bg-accent]="e.tipo === 'sinConexion'"
         [class.text-on-accent]="e.tipo === 'sinConexion'"
         [class.border-border-custom]="e.tipo !== 'sinConexion'"
         [class.bg-surface]="e.tipo !== 'sinConexion'"
         [class.text-text-primary]="e.tipo !== 'sinConexion'"
         style="bottom: calc(var(--nav-space, 1rem) + 0.75rem);">

      <span class="flex items-center gap-2">
        <!-- Sin conexión: nube tachada -->
        <svg *ngIf="e.tipo === 'sinConexion'" class="h-4 w-4 shrink-0" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="m2 2 20 20"/>
          <path d="M5.8 5.8A6 6 0 0 0 6 18h11a4 4 0 0 0 1.9-.5"/>
          <path d="M11 5.1a6 6 0 0 1 7 5.4 4 4 0 0 1 2.4 2"/>
        </svg>

        <!-- Sincronizando: giro continuo -->
        <svg *ngIf="e.tipo === 'subiendo'" class="girando h-4 w-4 shrink-0" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-6.2-8.6"/>
        </svg>

        <!-- Todo subido -->
        <svg *ngIf="e.tipo === 'listo'" class="h-4 w-4 shrink-0 text-success" viewBox="0 0 24 24"
             fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"
             stroke-linejoin="round" aria-hidden="true">
          <path d="M20 6 9 17l-5-5"/>
        </svg>

        {{ e.texto }}
      </span>
    </div>
  `,
  styles: [`
    .aviso { animation: entrar 320ms cubic-bezier(0.16, 1, 0.3, 1); }
    @keyframes entrar {
      from { opacity: 0; transform: translate(-50%, 12px); }
      to   { opacity: 1; transform: translate(-50%, 0); }
    }

    .girando { animation: girar 900ms linear infinite; }
    @keyframes girar { to { transform: rotate(360deg); } }

    @media (prefers-reduced-motion: reduce) {
      .aviso { animation: none; }
      .girando { animation-duration: 2.4s; }
    }
  `]
})
export class SyncIndicator {

  private conexion = inject(ConnectivityService);
  private sync = inject(OfflineSyncService);

  estado = computed<{ tipo: 'sinConexion' | 'subiendo' | 'listo'; texto: string } | null>(() => {
    const pendientes = this.sync.pendientes();

    if (this.sync.sincronizando()) {
      return { tipo: 'subiendo', texto: 'Subiendo tus series…' };
    }

    if (!this.conexion.enLinea()) {
      return pendientes > 0
        ? {
            tipo: 'sinConexion',
            texto: pendientes === 1
              ? 'Sin conexión · 1 serie guardada'
              : `Sin conexión · ${pendientes} series guardadas`
          }
        : { tipo: 'sinConexion', texto: 'Sin conexión · sigue entrenando' };
    }

    // Con conexión y cola vacía no hay nada que decir. El caso de "recién
    // sincronizado" lo anuncia el toast, que se va solo; dejar aquí un check
    // permanente sería ruido.
    return pendientes > 0
      ? { tipo: 'subiendo', texto: `${pendientes} por subir` }
      : null;
  });
}
