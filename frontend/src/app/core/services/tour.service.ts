import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

export interface PasoGuia {
  /** A qué pantalla hay que ir para este paso. Vacío = la que esté. */
  ruta?: string;
  /** Valor de `data-guia` del elemento a resaltar. Vacío = tarjeta centrada. */
  ancla?: string;
  titulo: string;
  texto: string;
  /**
   * Si el elemento no aparece, saltar el paso en vez de enseñar la tarjeta
   * suelta. Para lo que depende de los datos: sin rutina activa no hay plan
   * de hoy, y explicarlo señalando al vacío no ayuda a nadie.
   */
  omitirSiFalta?: boolean;
}

const CLAVE = 'nexlift.guia.vista';

/**
 * La guía de la app: el recorrido que se ofrece la primera vez, justo después
 * del cuestionario inicial.
 *
 * Existe porque la app tiene cosas que no se ven hasta que entras (el modo
 * foco, la ficha de un ejercicio, el mapa muscular). Descubrirlas por
 * casualidad es cuestión de suerte, y quien no las descubre concluye que la
 * app hace menos de lo que hace.
 *
 * La guía **navega**. Antes solo podía señalar las pestañas de la barra
 * inferior, porque `data-guia` únicamente existía ahí: el recorrido era una
 * vuelta por los botones de navegación sin entrar en ninguna pantalla. Ahora
 * cada paso dice a qué pantalla pertenece, el servicio va, y el resaltado
 * espera a que el elemento exista.
 *
 * Se puede saltar en cualquier momento, y por eso al saltarla se avisa de que
 * está en Ajustes: una guía que desaparece para siempre al primer toque es
 * peor que no tenerla.
 */
@Injectable({ providedIn: 'root' })
export class TourService {

  private router = inject(Router);

  readonly pasos: PasoGuia[] = [
    {
      ruta: '/dashboard',
      titulo: 'Bienvenido a NexLift',
      texto: 'Un minuto y sabes dónde está todo. Puedes saltártelo cuando quieras.'
    },
    {
      ruta: '/dashboard',
      ancla: 'inicio-plan',
      omitirSiFalta: true,
      titulo: 'Lo que toca hoy',
      texto: 'Tu rutina activa y el día que te toca, ya elegido. Si dejaste una sesión a medias, aquí te la ofrece para seguir donde ibas.'
    },
    {
      ruta: '/dashboard',
      ancla: 'inicio-express',
      omitirSiFalta: true,
      titulo: 'Un día sin tiempo',
      texto: 'Dices qué quieres entrenar y cuánto rato tienes, y te monta la sesión con lo que cabe: series, repeticiones y descansos incluidos.'
    },
    {
      ruta: '/dashboard',
      ancla: 'nav-entrenar',
      titulo: 'Empezar desde donde sea',
      texto: 'Este botón arranca el entrenamiento que toca sin pasar por ningún menú. Si tienes una sesión abierta, late en verde.'
    },
    {
      ruta: '/rutinas',
      ancla: 'rutinas-generar',
      titulo: 'Rutinas',
      texto: 'Puedes crearla a mano o generarla a partir de tu perfil. Dentro de cada día, «Revisar este día» te dice qué le falta y por qué.'
    },
    {
      ruta: '/progreso',
      ancla: 'progreso-pestanas',
      titulo: 'Progreso',
      texto: 'En Actividad, el calendario y el volumen por semana. En Cuerpo, qué músculos estás trabajando de verdad, tus mejores marcas y tu peso.'
    },
    {
      ruta: '/perfil',
      ancla: 'perfil-ajustes',
      titulo: 'Cómo se porta la app',
      texto: 'Modo foco, aviso al terminar el descanso, vibración, unidades. Y aquí mismo puedes volver a ver esta guía.'
    },
    {
      ruta: '/dashboard',
      titulo: 'Ya está',
      texto: 'Una cosa más: durante el entrenamiento, toca la imagen de un ejercicio y te explica cómo se hace y qué músculos trabaja.'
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
    this.irADondeToca();
  }

  siguiente() {
    if (this.esUltimo) {
      this.terminar();
      return;
    }
    this.paso.update(p => p + 1);
    this.irADondeToca();
  }

  anterior() {
    if (this.paso() === 0) return;
    this.paso.update(p => p - 1);
    this.irADondeToca();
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

  /**
   * Lleva a la pantalla del paso, si no se está ya en ella.
   *
   * Se compara con `startsWith` y no con igualdad porque las rutas pueden
   * llevar parámetros de consulta (se llega a Progreso con `?dia=` desde el
   * resumen de una sesión) y navegar de nuevo reiniciaría la pantalla para
   * nada.
   */
  private irADondeToca() {
    const destino = this.pasoActual?.ruta;
    if (!destino) return;
    if (this.router.url.split('?')[0] === destino) return;
    this.router.navigateByUrl(destino);
  }
}
