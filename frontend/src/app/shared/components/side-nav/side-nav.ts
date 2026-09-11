import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NAV_ITEMS } from '../nav-items';
import { NextWorkoutService } from '../../../core/services/next-workout.service';

/**
 * Navegación lateral, solo de `lg` en adelante.
 *
 * En pantalla ancha una barra inferior no tiene sentido: está pensada para el
 * pulgar y ahí queda flotando en mitad de la nada. Además, al ocupar la columna
 * izquierda deja de haber 1.000 px de fondo vacío a los lados del contenido.
 */
@Component({
  selector: 'app-side-nav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="hidden lg:flex fixed inset-y-0 left-0 z-40 w-[248px] flex-col
                  border-r border-border-custom bg-surface/40 px-4 py-6">

      <a routerLink="/dashboard"
         class="flex items-center gap-3 px-3 mb-8 no-underline">
        <img src="/img/logo.webp" alt="NexLift" width="32" height="32" class="w-8 h-8 object-contain">
        <span class="text-lg font-black tracking-tight text-text-primary">NexLift</span>
      </a>

      <!--
        El mismo boton que en la barra del movil. En escritorio no hay barra
        inferior, asi que sin esto entrenar seguiria estando solo en Inicio.
      -->
      <button type="button" (click)="siguiente.ir()"
              class="btn-primary mb-6 flex w-full items-center justify-center gap-2 py-3 text-sm">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 7v10"/><path d="M18 7v10"/>
          <path d="M3 10h3v4H3z"/><path d="M18 10h3v4h-3z"/>
          <path d="M6 12h12"/>
        </svg>
        {{ siguiente.etiqueta() }}
        <span *ngIf="siguiente.pendiente()" class="h-2 w-2 rounded-full bg-success" aria-hidden="true"></span>
      </button>

      <nav class="flex flex-col gap-1" aria-label="Navegación principal">
        <a *ngFor="let item of navItems"
           [routerLink]="item.href"
           [attr.data-guia]="item.guia"
           routerLinkActive="activo"
           #rla="routerLinkActive"
           [attr.aria-current]="rla.isActive ? 'page' : null"
           class="flex items-center gap-3 rounded-xl px-3 py-2.5 no-underline transition-colors"
           [ngClass]="rla.isActive
             ? 'bg-accent/15 text-accent font-semibold'
             : 'text-subtle hover:text-text-primary hover:bg-surface'">
          <ng-container *ngComponentOutlet="item.comp; inputs: { size: 20 }"></ng-container>
          <span class="text-sm">{{ item.name }}</span>
        </a>
      </nav>
    </aside>
  `
})
export class SideNav {
  navItems = NAV_ITEMS;
  siguiente = inject(NextWorkoutService);
}
