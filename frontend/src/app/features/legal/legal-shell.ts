import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

/**
 * Marco común de las páginas legales y de contacto: cabecera con vuelta atrás,
 * ancho de lectura cómodo, estilos de texto y pie con los enlaces cruzados.
 *
 * El contenido se proyecta, así que cada página solo escribe su texto.
 */
@Component({
  selector: 'app-legal-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-canvas">
      <header class="sticky top-0 z-40 bg-canvas/95 backdrop-blur border-b border-border-custom"
              style="padding-top: env(safe-area-inset-top, 0px);">
        <div class="max-w-2xl mx-auto flex items-center gap-3 px-5 py-4">
          <a routerLink="/"
             aria-label="Volver al inicio"
             class="w-10 h-10 shrink-0 rounded-full border border-border-custom flex items-center justify-center text-text-primary hover:bg-surface transition-colors no-underline">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <span class="font-black text-text-primary tracking-tight truncate">{{ titulo }}</span>
        </div>
      </header>

      <main class="max-w-2xl mx-auto px-5 py-10"
            style="padding-bottom: calc(3rem + env(safe-area-inset-bottom, 0px));">
        <h1 class="text-3xl sm:text-4xl font-black text-text-primary tracking-tight m-0 mb-2"
            style="text-wrap: balance;">{{ titulo }}</h1>
        <p class="text-sm text-subtle m-0 mb-10">Última actualización: {{ actualizado }}</p>

        <div class="legal-contenido flex flex-col gap-6">
          <ng-content></ng-content>
        </div>

        <nav class="mt-14 pt-8 border-t border-border-custom flex flex-wrap gap-x-6 gap-y-2 text-sm"
             aria-label="Otras páginas legales">
          <a routerLink="/privacidad" class="text-subtle hover:text-accent transition-colors">Privacidad</a>
          <a routerLink="/terminos" class="text-subtle hover:text-accent transition-colors">Términos</a>
          <a routerLink="/contacto" class="text-subtle hover:text-accent transition-colors">Contacto</a>
        </nav>
      </main>
    </div>
  `,
  styles: [`
    .legal-contenido ::ng-deep h2 {
      font-size: 1.25rem;
      font-weight: 800;
      color: var(--text-primary);
      margin: 1.5rem 0 0;
      letter-spacing: -0.01em;
    }
    .legal-contenido ::ng-deep h3 {
      font-size: 1rem;
      font-weight: 700;
      color: var(--text-primary);
      margin: 0.75rem 0 0;
    }
    .legal-contenido ::ng-deep p,
    .legal-contenido ::ng-deep li {
      color: color-mix(in srgb, var(--text-primary) 72%, transparent);
      line-height: 1.7;
      margin: 0;
    }
    .legal-contenido ::ng-deep ul {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin: 0;
      padding-left: 1.25rem;
    }
    .legal-contenido ::ng-deep strong {
      color: var(--text-primary);
      font-weight: 600;
    }
    .legal-contenido ::ng-deep a {
      color: var(--accent);
      text-underline-offset: 3px;
    }
    .legal-contenido ::ng-deep .destacado {
      border: 1px solid var(--border-custom);
      border-left: 3px solid var(--accent);
      background: color-mix(in srgb, var(--surface) 60%, transparent);
      border-radius: 0 0.75rem 0.75rem 0;
      padding: 1rem 1.25rem;
    }
  `]
})
export class LegalShell {
  @Input({ required: true }) titulo = '';
  /**
   * Fecha por defecto de las tres paginas legales.
   *
   * Se toca a mano y a proposito: no es la fecha de compilacion, sino la del
   * ultimo cambio con efectos sobre quien lee. Si saliera de `new Date()`
   * cambiaria en cada despliegue y dejaria de significar nada; y si no se
   * tocara al reescribir el texto, diria que no ha cambiado cuando si lo ha
   * hecho. Al reescribir una de estas paginas, actualizala.
   *
   * 27 de septiembre de 2026: las tres pasan del marco europeo (RGPD, AEPD) al
   * peruano (Ley N.o 29733, ANPD, INDECOPI) y se rellenan los datos del titular.
   */
  @Input() actualizado = '27 de septiembre de 2026';
}
