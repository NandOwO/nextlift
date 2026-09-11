import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { LegalShell } from './legal-shell';

/**
 * Política de privacidad.
 *
 * IMPORTANTE: es una redacción base, no un texto revisado por un abogado.
 * Antes de publicar hay que:
 *   1. Rellenar los datos marcados como [PENDIENTE] (titular, domicilio, correo).
 *   2. Confirmar la región real del proyecto de Supabase y sus subencargados.
 *   3. Revisarla con asesoría legal: la app trata datos de salud, que el RGPD
 *      considera categoría especial (art. 9) y exigen consentimiento explícito.
 */
@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [LegalShell, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-legal-shell titulo="Política de privacidad">

      <p>
        Esta política explica qué datos recoge NexLift, para qué los usa, con
        quién se comparten y cómo puedes controlarlos. Está escrita para que se
        entienda; si algo no queda claro, <a routerLink="/contacto">escríbenos</a>.
      </p>

      <h2>1. Quién trata tus datos</h2>
      <p>
        El responsable del tratamiento es <strong>[PENDIENTE: nombre o razón social del titular]</strong>,
        con domicilio en <strong>[PENDIENTE: domicilio]</strong> y correo de contacto
        <strong>[PENDIENTE: correo de privacidad]</strong>.
      </p>

      <h2>2. Qué datos recogemos</h2>
      <h3>Datos de cuenta</h3>
      <ul>
        <li>Nombre y dirección de correo electrónico.</li>
        <li>Contraseña, guardada siempre cifrada con bcrypt. Nadie, tampoco nosotros, puede leerla.</li>
      </ul>

      <h3>Datos de entrenamiento</h3>
      <ul>
        <li>Rutinas, ejercicios, series, repeticiones, pesos y tiempos de descanso.</li>
        <li>Fechas y duración de cada sesión.</li>
      </ul>

      <h3>Datos de salud</h3>
      <ul>
        <li>Peso corporal, altura, edad, sexo y porcentaje de grasa corporal.</li>
        <li>Nivel de actividad, experiencia entrenando y objetivo.</li>
        <li>Fotos de progreso, si decides subirlas.</li>
      </ul>

      <div class="destacado">
        <p>
          El RGPD clasifica los datos de salud como <strong>categoría especial</strong>.
          Solo los tratamos con tu consentimiento explícito, que das al completar
          el cuestionario inicial, y únicamente para generar y ajustar tus rutinas
          y mostrarte tu evolución. <strong>Nunca se usan para publicidad ni se
          venden a terceros.</strong>
        </p>
      </div>

      <h3>Datos técnicos</h3>
      <p>
        Para que la app funcione guardamos en tu dispositivo un identificador de
        sesión. No usamos cookies de seguimiento, ni perfiles publicitarios, ni
        herramientas de analítica de terceros.
      </p>

      <h2>3. Para qué los usamos y con qué base legal</h2>
      <ul>
        <li><strong>Prestarte el servicio</strong> (cuenta, rutinas, historial): ejecución del contrato entre tú y nosotros.</li>
        <li><strong>Generar y ajustar rutinas a partir de tus datos de salud</strong>: tu consentimiento explícito, que puedes retirar cuando quieras.</li>
        <li><strong>Mantener la seguridad</strong> (detectar accesos indebidos, evitar abusos): interés legítimo.</li>
        <li><strong>Cumplir obligaciones legales</strong> cuando corresponda.</li>
      </ul>

      <h2>4. Cuánto tiempo los guardamos</h2>
      <ul>
        <li>Mientras tengas la cuenta abierta.</li>
        <li>Si la eliminas, borramos tus datos personales en un plazo máximo de 30 días.</li>
        <li>Conservamos lo estrictamente necesario si una obligación legal lo exige.</li>
      </ul>

      <h2>5. Con quién se comparten</h2>
      <p>
        No vendemos ni cedemos tus datos. Solo trabajamos con los proveedores
        necesarios para que el servicio funcione:
      </p>
      <ul>
        <li>
          <strong>Supabase</strong> — alojamiento de la base de datos y de las fotos
          de progreso, en la región <strong>[PENDIENTE: confirmar región]</strong>.
        </li>
        <li>
          <strong>[PENDIENTE: proveedor de alojamiento del backend]</strong>.
        </li>
      </ul>
      <p>
        Todos actúan como encargados del tratamiento, bajo contrato y siguiendo
        nuestras instrucciones. Si alguno trata datos fuera del Espacio Económico
        Europeo, la transferencia se ampara en las Cláusulas Contractuales Tipo
        aprobadas por la Comisión Europea.
      </p>

      <h2>6. Tus derechos</h2>
      <p>Puedes ejercer en cualquier momento tu derecho a:</p>
      <ul>
        <li><strong>Acceder</strong> a los datos que tenemos sobre ti.</li>
        <li><strong>Rectificar</strong> los que sean inexactos.</li>
        <li><strong>Suprimir</strong> tu cuenta y todo su contenido.</li>
        <li><strong>Portar</strong> tus datos en un formato legible por máquina.</li>
        <li><strong>Oponerte</strong> a un tratamiento o pedir su <strong>limitación</strong>.</li>
        <li><strong>Retirar tu consentimiento</strong> para el tratamiento de datos de salud, sin que ello afecte a la licitud del tratamiento anterior.</li>
      </ul>
      <p>
        Escribe a <strong>[PENDIENTE: correo de privacidad]</strong>. Responderemos
        en un plazo máximo de un mes. Si no quedas conforme, puedes reclamar ante
        la <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">Agencia Española de Protección de Datos</a>.
      </p>

      <h2>7. Seguridad</h2>
      <ul>
        <li>Todo el tráfico viaja cifrado con TLS.</li>
        <li>Las contraseñas se almacenan con bcrypt, nunca en claro.</li>
        <li>El acceso a los datos exige un token de sesión válido, que se verifica en el servidor en cada petición.</li>
        <li>Ningún sistema es infalible: si se produjera una brecha que afecte a tus derechos, te avisaríamos y lo notificaríamos a la autoridad en menos de 72 horas.</li>
      </ul>

      <h2>8. Menores</h2>
      <p>
        NexLift no está dirigida a menores de 14 años. Si detectamos una cuenta de
        un menor de esa edad sin consentimiento de quien ejerce su tutela, la
        eliminaremos.
      </p>

      <h2>9. Cambios en esta política</h2>
      <p>
        Si la modificamos, actualizaremos la fecha del encabezado. Cuando el
        cambio sea relevante te avisaremos dentro de la aplicación antes de que
        entre en vigor.
      </p>

    </app-legal-shell>
  `
})
export class Privacy {}
