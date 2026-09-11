import { Injectable, signal } from '@angular/core';

export interface PasoGuia {
  /** Valor de `data-guia` del elemento a resaltar. Vacío = tarjeta centrada. */
  ancla?: string;
  titulo: string;
  texto: string;
}

const CLAVE = 'nexlift.guia.vista';

/**
 * La guía de la app: el recorrido que se ofrece la primera vez, justo después
 * del cuestionario inicial.
 *
 * Existe porque la app tiene cuatro pestañas y cosas que no se ven hasta que
 * entras (el modo foco, la revisión de un día, el mapa muscular). Descubrirlas
 * por casualidad es cuestión de suerte, y quien no las descubre concluye que la
 * app hace menos de lo que hace.
 *
 * Se puede saltar en cualquier momento, y por eso al saltarla se avisa de que
 * está en Ajustes: una guía que desaparece para siempre al primer toque es peor
 * que no tenerla.
 */
@Injectable({ providedIn: 'root' })
export class TourService {

  readonly pasos: PasoGuia[] = [
    {
      titulo: 'Bienvenido a NexLift',
      texto: 'Treinta segundos y sabes dónde está todo. Puedes saltártelo cuando quieras.'
    },
    {
      ancla: 'inicio',
      titulo: 'Inicio',
      texto: 'Tu próximo entrenamiento y el resumen de la semana. Si dejas una sesión a medias, aquí te la ofrece para seguir donde ibas.'
    },
    {
      ancla: 'rutinas',
      titulo: 'Rutinas',
      texto: 'Puedes crear una a mano o generarla a partir de tu perfil. Dentro de cada día, «Revisar este día» te dice qué le falta y por qué.'
    },
    {
      ancla: 'progreso',
      titulo: 'Progreso',
      texto: 'El calendario de lo que has entrenado, el volumen por semana, tus récords y qué músculos estás dejando de lado.'
    },
    {
      ancla: 'perfil',
      titulo: 'Perfil y ajustes',
      texto: 'Tus datos y cómo se comporta la app mientras entrenas: modo foco, aviso al terminar el descanso, vibración y pantalla encendida.'
    },
    {
      titulo: 'Ya está',
      texto: 'Si más adelante quieres repasarla, la tienes en Perfil → Ajustes.'
    }
  ];

  /** Si la guía está en pantalla ahora mismo. */
  readonly activo = signal(false);
  readonly paso = signal(0);

  get pasoActual(): PasoGuia {
    return this.pasos[this.paso()];
  }

  get esUltimo(): boolean {
    return this.paso() >= this.pasos.length - 1;
  }

  /**
   * Solo la primera vez. Se consulta con el almacenamiento del dispositivo, que
   * puede fallar (modo privado, permisos): si no se puede leer, se prefiere no
   * mostrarla antes que arriesgarse a repetirla en cada arranque.
   */
  pendiente(): boolean {
    try {
      return localStorage.getItem(CLAVE) !== 'si';
    } catch {
      return false;
    }
  }

  empezar() {
    this.paso.set(0);
    this.activo.set(true);
  }

  siguiente() {
    if (this.esUltimo) {
      this.terminar();
      return;
    }
    this.paso.update(p => p + 1);
  }

  anterior() {
    this.paso.update(p => Math.max(0, p - 1));
  }

  /** Cierra la guía y no la vuelve a ofrecer sola. */
  terminar() {
    this.activo.set(false);
    try {
      localStorage.setItem(CLAVE, 'si');
    } catch {
      // Sin almacenamiento la guía volverá a salir; es el mal menor.
    }
  }

  /** Desde Ajustes: la vuelve a lanzar aunque ya se hubiera visto. */
  reiniciar() {
    this.empezar();
  }
}
