import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LegalShell } from './legal-shell';
import { TITULAR, nombreDelTitular } from './titular';

/**
 * Página de contacto.
 *
 * Es un requisito de App Store y Google Play: toda app publicada debe ofrecer
 * una vía de contacto real y visible. Hasta ahora no había ninguna en toda la
 * aplicación.
 *
 * A propósito no lleva formulario: un formulario necesita un backend que envíe
 * correo y protección anti-bot. Un enlace mailto funciona hoy, no se puede
 * romper en silencio y llega igual.
 *
 * Las direcciones y los datos del titular salen de `titular.ts`, que es también
 * donde está la advertencia de que un correo `@…duckdns.org` no recibe nada
 * hasta que haya un MX apuntando a un buzón de verdad.
 */
@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, RouterModule, LegalShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-legal-shell titulo="Contacto">

      <p>
        Escríbenos para lo que necesites: un fallo, una idea, una duda sobre tus
        datos o cualquier otra cosa. Contestamos personas, no un formulario
        automático.
      </p>

      <div class="flex flex-col gap-3 mt-2">
        <a *ngFor="let via of vias"
           [href]="'mailto:' + via.correo"
           class="flex items-start gap-4 rounded-2xl border border-border-custom bg-surface/50 px-5 py-4 no-underline transition-colors hover:border-accent/50 hover:bg-surface">
          <span class="mt-0.5 text-accent" aria-hidden="true">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="via.icono" />
            </svg>
          </span>
          <span class="flex flex-col gap-1 min-w-0">
            <span class="font-bold text-text-primary">{{ via.titulo }}</span>
            <span class="text-sm text-subtle">{{ via.descripcion }}</span>
            <span class="text-sm font-medium text-accent break-all">{{ via.correo }}</span>
          </span>
        </a>
      </div>

      <h2>Cuánto tardamos</h2>
      <p>
        Respondemos en un plazo de <strong>2 a 3 días hábiles</strong>. Las
        solicitudes sobre datos personales tienen plazo legal: <strong>20 días
        hábiles</strong> para el derecho de acceso y <strong>10 días hábiles</strong>
        para los demás, según el Reglamento de la Ley N.º 29733. Solemos contestar
        mucho antes.
      </p>

      <h2>Si nos escribes por un fallo</h2>
      <p>Con esto lo resolvemos mucho más rápido:</p>
      <ul>
        <li>Qué estabas haciendo cuando ocurrió.</li>
        <li>Qué esperabas que pasara y qué pasó en su lugar.</li>
        <li>Móvil o navegador que usabas.</li>
        <li>Una captura, si puedes.</li>
      </ul>
      <p>No incluyas nunca tu contraseña. Jamás te la pediremos.</p>

      <h2>Datos del titular</h2>
      <p>
        <strong>{{ titular }}</strong><br>
        {{ t.domicilio }}<br>
        <ng-container *ngIf="t.ruc">RUC {{ t.ruc }}<br></ng-container>
        {{ t.dominio }}
      </p>
      <p *ngIf="t.provisional" class="text-sm text-subtle">
        NexLift es un proyecto personal y aún no está constituido como empresa,
        así que todavía no hay razón social inscrita ni RUC que indicar. En cuanto
        lo esté, estos datos se publicarán aquí.
      </p>

      <p class="mt-4">
        Consulta también nuestra <a routerLink="/privacidad">política de privacidad</a>
        y los <a routerLink="/terminos">términos y condiciones</a>.
      </p>

    </app-legal-shell>
  `
})
export class Contact {
  readonly t = TITULAR;
  readonly titular = nombreDelTitular();

  vias = [
    {
      titulo: 'Soporte y sugerencias',
      descripcion: 'Fallos, dudas de uso o ideas para mejorar la app.',
      correo: TITULAR.correos.soporte,
      icono: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z'
    },
    {
      titulo: 'Privacidad y tus datos',
      descripcion: 'Acceso, rectificación, portabilidad o borrado de tu cuenta.',
      correo: TITULAR.correos.privacidad,
      icono: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z'
    },
    {
      titulo: 'Seguridad',
      descripcion: '¿Has encontrado una vulnerabilidad? Cuéntanoslo antes de publicarla.',
      correo: TITULAR.correos.seguridad,
      icono: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z'
    }
  ];
}
