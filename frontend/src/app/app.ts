import { Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { BottomNav } from './shared/components/bottom-nav/bottom-nav';
import { SideNav } from './shared/components/side-nav/side-nav';
import { SyncIndicator } from './shared/components/sync-indicator/sync-indicator';
import { AppTour } from './shared/components/app-tour/app-tour';
import { UpdateBanner } from './shared/components/update-banner/update-banner';
import { MetadatosRuta, MetaService } from './core/services/meta.service';
import { OfflineSyncService } from './core/services/offline-sync.service';
import { NotificationService } from './core/services/notification.service';
import { NextWorkoutService } from './core/services/next-workout.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BottomNav, SideNav, SyncIndicator, AppTour, UpdateBanner, CommonModule, ToastModule, ConfirmDialogModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  /**
   * Si se muestra la barra inferior. Sale de `data.chrome` de la ruta activa.
   * Antes lo decidían este componente y BottomNav por separado, cada uno con su
   * lista de rutas, y una de las dos ya estaba desactualizada.
   */
  mostrarNav = false;

  private router = inject(Router);
  private ruta = inject(ActivatedRoute);
  private metadatos = inject(MetaService);
  private sync = inject(OfflineSyncService);
  private notificaciones = inject(NotificationService);

  /**
   * Que toca entrenar. Se pide aqui, en el armazon, y no dentro de la barra
   * inferior: en escritorio esa barra se oculta con CSS pero sigue montada, asi
   * que "funcionaba" por accidente. El dia que se quitara de verdad, el boton de
   * la navegacion lateral se habria quedado sin datos sin que nadie se enterase.
   */
  private siguiente = inject(NextWorkoutService);

  constructor() {
    // La carga ya no se pide aquí: NextWorkoutService se suscribe a la sesión
    // y se refresca solo al entrar y al salir. Hacerlo en este constructor
    // significaba pedirlo una vez, en el login, cuando todavía no hay sesión.

    // Aviso al terminar de subir la cola. Se anuncia una vez y se va: el
    // indicador permanente ya desaparece solo cuando no queda nada.
    effect(() => {
      const subidas = this.sync.ultimasSincronizadas();
      if (subidas > 0) {
        this.notificaciones.exito(
          subidas === 1
            ? 'Se ha subido 1 serie que tenías guardada.'
            : `Se han subido ${subidas} series que tenías guardadas.`,
          'Ya está todo al día');
        this.sync.ultimasSincronizadas.set(0);
      }
    });

    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map(evento => ({ datos: this.datosDeRutaActiva(), url: evento.urlAfterRedirects }))
    ).subscribe(({ datos, url }) => {
      this.mostrarNav = datos?.['chrome'] === true;

      if (datos?.['titulo']) {
        this.metadatos.aplicar(datos as unknown as MetadatosRuta, url);
      }

      // Cada pantalla empieza arriba: al navegar, el navegador conserva el
      // scroll anterior y se entraba a mitad de la lista.
      window.scrollTo({ top: 0 });
    });
  }

  /** Baja hasta la ruta hoja, que es la que lleva los datos. */
  private datosDeRutaActiva(): Record<string, unknown> | undefined {
    let ruta = this.ruta.firstChild;
    while (ruta?.firstChild) {
      ruta = ruta.firstChild;
    }
    return ruta?.snapshot.data;
  }
}
