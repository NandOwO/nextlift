import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LegalShell } from './legal-shell';
import { TITULAR, nombreDelTitular } from './titular';

/**
 * Política de privacidad.
 *
 * Marco legal: Perú. Ley N.º 29733, Ley de Protección de Datos Personales, y su
 * Reglamento. La versión anterior estaba escrita sobre el RGPD europeo y citaba
 * a la Agencia Española de Protección de Datos, las Cláusulas Contractuales Tipo
 * de la Comisión Europea y el Espacio Económico Europeo: nada de eso aplica a un
 * servicio prestado desde Perú, y remitía al usuario a una autoridad a la que no
 * puede reclamar.
 *
 * IMPORTANTE: sigue siendo una redacción base, no un texto revisado por un
 * abogado. Antes de publicar:
 *   1. Constituir la entidad y rellenar `titular.ts` (ver `provisional` allí).
 *   2. Confirmar con asesoría legal los plazos y el deber de comunicar brechas:
 *      aquí se citan los del Reglamento vigente, pero conviene verificarlos
 *      contra el texto publicado antes de darlos por buenos frente al usuario.
 *   3. Revisar el apartado de datos sensibles: la app trata datos de salud, que
 *      el artículo 2.5 de la Ley considera sensibles y exigen consentimiento
 *      expreso.
 */
@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [CommonModule, LegalShell, RouterModule],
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
        El responsable del tratamiento es <strong>{{ titular }}</strong>, con
        domicilio en <strong>{{ t.domicilio }}</strong> y correo de contacto
        <strong>{{ t.correos.privacidad }}</strong>.
      </p>

      <!--
        Sin entidad constituida no hay razón social ni RUC que dar. Se dice, en
        vez de dejar el hueco o de inventar una empresa: quien lee una política
        de privacidad tiene derecho a saber a quién le está confiando sus datos.
      -->
      <p *ngIf="t.provisional">
        NexLift es un proyecto personal y todavía no está constituido como
        empresa, de modo que no hay razón social inscrita ni RUC que indicar. En
        cuanto lo esté, estos datos se publicarán aquí. Mientras tanto, la
        persona responsable atiende las solicitudes en la dirección de arriba.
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
          El artículo 2.5 de la Ley N.º 29733 considera los datos referidos a la
          salud <strong>datos sensibles</strong>. Solo los tratamos con tu
          <strong>consentimiento expreso</strong>, que das al completar el
          cuestionario inicial, y únicamente para generar y ajustar tus rutinas y
          mostrarte tu evolución. <strong>Nunca se usan para publicidad ni se
          venden a terceros.</strong> Puedes retirar ese consentimiento cuando
          quieras, y dejaremos de tratarlos.
        </p>
      </div>

      <h3>Datos técnicos</h3>
      <p>
        Para que la app funcione guardamos en tu dispositivo un identificador de
        sesión. No usamos cookies de seguimiento, ni perfiles publicitarios, ni
        herramientas de analítica de terceros.
      </p>

      <h2>3. Para qué los usamos</h2>
      <p>
        La regla general de la Ley N.º 29733 es tu consentimiento, que pedimos al
        registrarte y al completar el cuestionario. Tratamos tus datos para:
      </p>
      <ul>
        <li><strong>Prestarte el servicio</strong>: mantener tu cuenta, tus rutinas y tu historial. La Ley exime de pedir consentimiento aparte cuando el tratamiento es necesario para ejecutar la relación contractual entre tú y nosotros.</li>
        <li><strong>Generar y ajustar rutinas a partir de tus datos de salud</strong>: con tu consentimiento expreso, que puedes retirar cuando quieras.</li>
        <li><strong>Mantener la seguridad</strong>: detectar accesos indebidos y evitar abusos del servicio.</li>
        <li><strong>Cumplir obligaciones legales</strong> cuando corresponda.</li>
      </ul>
      <p>
        No tomamos decisiones sobre ti de forma automatizada que tengan efectos
        jurídicos: las rutinas que propone la app son una sugerencia de
        entrenamiento, y las apruebas o las cambias tú.
      </p>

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
          <strong>Supabase</strong> — alojamiento de la base de datos y de las
          fotos de progreso, en servidores ubicados en
          <strong>Estados Unidos</strong> (región <code>us-east-2</code>).
        </li>
        <li>
          <strong>Servidor propio del titular</strong> — la aplicación y su API se
          sirven desde un equipo del titular en <strong>{{ t.pais }}</strong>,
          accesible en <code>{{ t.dominio }}</code>. No intervienen terceros en
          este alojamiento.
        </li>
      </ul>
      <p>
        Todos actúan como encargados del tratamiento y siguen nuestras
        instrucciones.
      </p>
      <p>
        Guardar tus datos en Supabase supone un
        <strong>flujo transfronterizo de datos personales</strong> hacia Estados
        Unidos, en los términos del artículo 15 de la Ley N.º 29733. Esa
        transferencia se ampara en tu consentimiento, que te pedimos al
        registrarte, y en las obligaciones de confidencialidad y seguridad que el
        proveedor asume por contrato.
      </p>

      <h2>6. Tus derechos</h2>
      <p>
        La Ley N.º 29733 te reconoce, en cualquier momento, el derecho a:
      </p>
      <ul>
        <li><strong>Información</strong>: saber qué datos tenemos y para qué los usamos.</li>
        <li><strong>Acceso</strong>: obtener copia de los datos que tenemos sobre ti.</li>
        <li><strong>Actualización, inclusión y rectificación</strong>: corregir los que sean inexactos o incompletos.</li>
        <li><strong>Supresión o cancelación</strong>: eliminar tu cuenta y todo su contenido.</li>
        <li><strong>Oposición</strong>: oponerte a un tratamiento concreto.</li>
        <li><strong>Impedir el suministro</strong> de tus datos a terceros.</li>
        <li><strong>Tratamiento objetivo</strong>: no ser objeto de una decisión basada solo en un tratamiento automatizado que te valore.</li>
        <li><strong>Portabilidad</strong>: llevarte tus datos en un formato legible por máquina.</li>
        <li><strong>Retirar tu consentimiento</strong> para el tratamiento de datos de salud, sin que ello afecte a la licitud del tratamiento anterior.</li>
      </ul>
      <p>
        Escribe a <strong>{{ t.correos.privacidad }}</strong>. Atenderemos tu
        solicitud dentro de los plazos del Reglamento de la Ley N.º 29733:
        <strong>20 días hábiles</strong> para el derecho de acceso y
        <strong>10 días hábiles</strong> para los demás, prorrogables cuando la
        norma lo permite y avisándote si hace falta.
      </p>
      <p>
        Si no quedas conforme, puedes reclamar ante la
        <strong>Autoridad Nacional de Protección de Datos Personales</strong>,
        del <a href="https://www.gob.pe/minjus" target="_blank" rel="noopener noreferrer">Ministerio
        de Justicia y Derechos Humanos</a>.
      </p>

      <h2>7. Seguridad</h2>
      <ul>
        <li>Todo el tráfico viaja cifrado con TLS.</li>
        <li>Las contraseñas se almacenan con bcrypt, nunca en claro.</li>
        <li>El acceso a los datos exige un token de sesión válido, que se verifica en el servidor en cada petición.</li>
        <li>Ningún sistema es infalible: si se produjera una brecha que afecte a tus derechos, te avisaríamos y lo comunicaríamos a la Autoridad Nacional de Protección de Datos Personales en el plazo que exige el Reglamento.</li>
      </ul>

      <h2>8. Menores</h2>
      <p>
        NexLift no está dirigida a menores de 14 años. El Reglamento de la Ley
        N.º 29733 exige el consentimiento de quien ejerce la patria potestad o la
        tutela para tratar datos de menores de esa edad; si detectamos una cuenta
        así sin ese consentimiento, la eliminaremos.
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
export class Privacy {
  readonly t = TITULAR;
  readonly titular = nombreDelTitular();
}
