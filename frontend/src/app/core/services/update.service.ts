import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';

/**
 * Avisa cuando hay una versión nueva de la app instalada.
 *
 * Sin esto, el service worker descarga la versión nueva pero sigue sirviendo
 * la vieja hasta que se cierran todas las pestañas. En una PWA instalada eso
 * puede ser días: la gente no cierra la app, la deja en segundo plano. Una
 * corrección desplegada por la mañana no llegaría hasta la semana siguiente.
 *
 * El aviso no se impone: recargar en mitad de una serie perdería lo que se
 * esté escribiendo. Se ofrece, y quien decide es la persona.
 */
@Injectable({ providedIn: 'root' })
export class UpdateService {

  private sw = inject(SwUpdate);
  private router = inject(Router);

  /** Hay una versión nueva descargada y lista para activarse. */
  readonly hayVersionNueva = signal(false);
  readonly actualizando = signal(false);

  constructor() {
    if (!this.sw.isEnabled) return;   // en desarrollo no hay service worker

    this.sw.versionUpdates
      .pipe(filter(e => e.type === 'VERSION_READY'))
      .subscribe(() => this.hayVersionNueva.set(true));

    /*
     * El navegador ha tirado de la caché ficheros que el service worker daba
     * por suyos (pasa cuando el sistema anda justo de espacio). A partir de
     * ahí la app puede quedarse a medias, así que aquí sí se recarga sin
     * preguntar: es eso o una pantalla rota.
     */
    this.sw.unrecoverable.subscribe(() => location.reload());

    // Una comprobación al arrancar y otra cada seis horas. El service worker
    // solo mira si hay versión nueva cuando se le pide.
    this.comprobar();
    setInterval(() => this.comprobar(), 6 * 60 * 60 * 1000);
  }

  /**
   * Activa la versión nueva y recarga.
   *
   * La recarga es necesaria: activar el service worker nuevo no cambia el
   * código que ya está corriendo en la página.
   */
  async actualizar(): Promise<void> {
    if (this.actualizando()) return;
    this.actualizando.set(true);
    try {
      await this.sw.activateUpdate();
      location.reload();
    } catch {
      // Si falla la activación, recargar a secas también sirve: al cargar de
      // nuevo, el service worker toma el control de la versión descargada.
      location.reload();
    }
  }

  /** Durante un entrenamiento no se ofrece nada: hay datos a medio escribir. */
  entrenando(): boolean {
    return this.router.url.startsWith('/workout');
  }

  private comprobar(): void {
    this.sw.checkForUpdate().catch(() => { /* sin red; ya se reintentará */ });
  }
}
