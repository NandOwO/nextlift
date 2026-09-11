import { Injectable, effect, signal } from '@angular/core';

/** Ajustes que el usuario controla. Todos viven en el dispositivo. */
export interface Preferencias {
  /**
   * Modo foco: el entrenamiento se abre ejercicio a ejercicio en vez de en
   * lista, la pantalla no se apaga y el descanso ocupa la pantalla entera.
   * Pensado para usar el móvil apoyado, de pie, entre series.
   */
  modoFoco: boolean;

  /** Avisar cuando termine el descanso, aunque la app esté en segundo plano. */
  avisarDescanso: boolean;

  /** Vibrar al completar una serie y al terminar el descanso. */
  vibrar: boolean;

  /** Impedir que la pantalla se apague durante el entrenamiento. */
  mantenerPantalla: boolean;
}

const POR_DEFECTO: Preferencias = {
  modoFoco: false,
  avisarDescanso: true,
  vibrar: true,
  mantenerPantalla: true
};

/**
 * Ajustes del usuario, guardados en el dispositivo.
 *
 * No van al servidor a propósito: son preferencias de *este* móvil. Mantener la
 * pantalla encendida tiene sentido en el que llevas al gimnasio y ninguno en el
 * portátil de casa, así que sincronizarlas sería más molesto que útil.
 */
@Injectable({ providedIn: 'root' })
export class PreferencesService {

  private static readonly CLAVE = 'nexlift.preferencias.v1';

  private readonly estado = signal<Preferencias>(this.leer());

  readonly preferencias = this.estado.asReadonly();

  constructor() {
    effect(() => {
      const actuales = this.estado();
      try {
        localStorage.setItem(PreferencesService.CLAVE, JSON.stringify(actuales));
      } catch {
        // Navegación privada o almacenamiento bloqueado: los ajustes viven solo
        // en memoria durante esta sesión. Molesto, pero no rompe nada.
      }
    });
  }

  /** Lectura puntual, para código que no está en un contexto reactivo. */
  get valor(): Preferencias {
    return this.estado();
  }

  cambiar<K extends keyof Preferencias>(clave: K, valor: Preferencias[K]): void {
    this.estado.update(p => ({ ...p, [clave]: valor }));
  }

  alternar(clave: keyof Preferencias): void {
    this.estado.update(p => ({ ...p, [clave]: !p[clave] }));
  }

  restaurar(): void {
    this.estado.set({ ...POR_DEFECTO });
  }

  private leer(): Preferencias {
    try {
      const crudo = localStorage.getItem(PreferencesService.CLAVE);
      if (!crudo) return { ...POR_DEFECTO };
      // Se fusiona con los valores por defecto para que añadir un ajuste nuevo
      // no deje a quien ya tenía preferencias guardadas con el campo indefinido.
      return { ...POR_DEFECTO, ...JSON.parse(crudo) };
    } catch {
      return { ...POR_DEFECTO };
    }
  }
}
