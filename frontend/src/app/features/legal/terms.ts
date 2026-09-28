import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LegalShell } from './legal-shell';
import { TITULAR, nombreDelTitular } from './titular';

/**
 * Términos y condiciones.
 *
 * Marco legal: Perú. La versión anterior se remitía a «la legislación española»
 * y a los tribunales del domicilio del consumidor según el derecho europeo, que
 * no es donde se presta este servicio. Aquí se citan el Código de Protección y
 * Defensa del Consumidor (Ley N.º 29571) e INDECOPI, que es a donde de verdad
 * puede acudir quien use la app.
 *
 * IMPORTANTE: redacción base, no revisada por un abogado. Antes de publicar hay
 * que constituir la entidad y rellenar `titular.ts`, y revisar con asesoría
 * legal sobre todo el apartado de salud: una app que sugiere cargas necesita un
 * descargo claro y visible, y el límite de responsabilidad no puede recortar
 * los derechos que el Código del Consumidor declara irrenunciables.
 */
@Component({
  selector: 'app-terms',
  standalone: true,
  imports: [CommonModule, LegalShell, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-legal-shell titulo="Términos y condiciones">

      <p>
        Al crear una cuenta en NexLift aceptas estas condiciones. Están escritas
        para leerse de una sentada; si algo no te encaja,
        <a routerLink="/contacto">dínoslo</a>.
      </p>

      <h2>1. Qué es NexLift</h2>
      <p>
        NexLift es una aplicación para planificar rutinas de gimnasio, registrar
        tus series y seguir tu progreso. El servicio lo presta
        <strong>{{ titular }}</strong>, con domicilio en
        <strong>{{ t.domicilio }}</strong>, a través de
        <code>{{ t.dominio }}</code>.
      </p>
      <p *ngIf="t.provisional">
        NexLift todavía no está constituido como empresa. Se ofrece como proyecto
        personal y sin coste; cuando exista entidad inscrita, su razón social y
        su RUC se publicarán aquí y en la
        <a routerLink="/contacto">página de contacto</a>.
      </p>

      <div class="destacado">
        <h2 style="margin-top:0">2. NexLift no es un consejo médico</h2>
        <p>
          Las rutinas, cargas y repeticiones que sugiere la aplicación se generan
          automáticamente a partir de los datos que introduces. <strong>No son una
          prescripción médica ni sustituyen la valoración de un profesional
          de la salud ni de un entrenador cualificado.</strong>
        </p>
        <p>
          Consulta con un profesional antes de empezar un programa de
          entrenamiento, especialmente si tienes una lesión, una enfermedad
          previa, estás embarazada o llevas tiempo sin hacer ejercicio.
          <strong>Entrenas bajo tu propia responsabilidad.</strong> Si notas
          dolor, mareo o cualquier síntoma extraño, para y busca atención médica.
        </p>
      </div>

      <h2>3. Tu cuenta</h2>
      <ul>
        <li>Debes tener al menos 14 años para registrarte.</li>
        <li>Los datos que facilites deben ser veraces: de ellos dependen las rutinas que te propone la app.</li>
        <li>Eres responsable de tu contraseña y de lo que ocurra en tu cuenta. Avísanos si sospechas de un acceso no autorizado.</li>
        <li>Una persona, una cuenta.</li>
      </ul>

      <h2>4. Uso aceptable</h2>
      <p>Al usar NexLift te comprometes a no:</p>
      <ul>
        <li>Intentar acceder a cuentas o datos de otras personas.</li>
        <li>Automatizar peticiones de forma que degraden el servicio.</li>
        <li>Subir contenido ilegal, ofensivo o del que no tengas derechos.</li>
        <li>Descompilar, alterar o revender el servicio.</li>
      </ul>

      <h2>5. Tu contenido</h2>
      <p>
        Tus rutinas, registros y fotos siguen siendo tuyos. Al compartir una
        rutina mediante un enlace, nos autorizas únicamente a mostrarla a quien
        tenga ese enlace. Puedes dejar de compartirla cuando quieras y el enlace
        dejará de funcionar.
      </p>
      <p>
        Las fotos de progreso son privadas y solo tú puedes verlas desde tu cuenta.
      </p>

      <h2>6. Disponibilidad del servicio</h2>
      <p>
        Hacemos lo posible por mantener NexLift funcionando, pero no garantizamos
        disponibilidad ininterrumpida. La aplicación se sirve desde un equipo del
        titular, así que puede haber cortes por mantenimiento, por fallos de
        conexión o de suministro, o por causas ajenas. Tampoco garantizamos que
        la aplicación esté libre de errores.
      </p>
      <p>
        Podemos cambiar o retirar funciones. Si un cambio te afecta de forma
        relevante, avisaremos dentro de la aplicación.
      </p>

      <h2>7. Límite de responsabilidad</h2>
      <p>
        En la medida en que lo permita la ley, no respondemos por lesiones
        derivadas del ejercicio físico, por pérdida de datos causada por terceros
        o fuerza mayor, ni por daños indirectos o lucro cesante.
      </p>
      <p>
        Nada en estos términos recorta los derechos que el
        <strong>Código de Protección y Defensa del Consumidor</strong>
        (Ley N.º 29571) reconoce como irrenunciables, ni excluye la
        responsabilidad que no pueda excluirse legalmente.
      </p>

      <h2>8. Cancelación</h2>
      <ul>
        <li>Puedes eliminar tu cuenta cuando quieras desde tu perfil, o pidiéndolo por escrito.</li>
        <li>Podemos suspender una cuenta que incumpla estos términos, avisando salvo que el incumplimiento sea grave o requiera acción inmediata.</li>
        <li>Al cerrarse la cuenta, tus datos se eliminan según lo descrito en la <a routerLink="/privacidad">política de privacidad</a>.</li>
      </ul>

      <h2>9. Cambios en estos términos</h2>
      <p>
        Si los modificamos, actualizaremos la fecha del encabezado y te avisaremos
        en la aplicación. Seguir usando NexLift después de un cambio implica
        aceptarlo; si no estás de acuerdo, puedes cerrar tu cuenta.
      </p>

      <h2>10. Ley aplicable y reclamos</h2>
      <p>
        Estos términos se rigen por la legislación peruana y se someten a los
        jueces y tribunales de <strong>Lima, Perú</strong>.
      </p>
      <p>
        Si algo no te ha parecido bien, escríbenos primero a
        <strong>{{ t.correos.soporte }}</strong>: casi todo se resuelve así. Si
        aun así no quedas conforme, como consumidor puedes acudir al
        <a href="https://www.indecopi.gob.pe" target="_blank" rel="noopener noreferrer">INDECOPI</a>.
        Para asuntos sobre tus datos personales, la vía es la Autoridad Nacional
        de Protección de Datos Personales, como se explica en la
        <a routerLink="/privacidad">política de privacidad</a>.
      </p>

    </app-legal-shell>
  `
})
export class Terms {
  readonly t = TITULAR;
  readonly titular = nombreDelTitular();
}
