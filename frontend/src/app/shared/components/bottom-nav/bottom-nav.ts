import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NAV_ITEMS } from '../nav-items';
import { NextWorkoutService } from '../../../core/services/next-workout.service';

/**
 * Barra de navegación inferior.
 *
 * Ya no decide si debe verse: eso lo determina `data.chrome` de la ruta y lo
 * aplica el componente raíz. Antes esa lógica estaba duplicada en los dos
 * sitios, con listas de rutas distintas y una de ellas obsoleta.
 *
 * Lleva además el botón de entrenar. Era la única acción que se repite todos
 * los días y no estaba a mano: había que volver a Inicio para empezar.
 */
@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bottom-nav.html',
  styles: [`
    /*
     * El boton sobresale de la barra. El borde del color del fondo lo recorta
     * contra ella y le da el hueco que hace que se lea como una pieza aparte y
     * no como una pestana mas grande.
     */
    .boton-entrenar { transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
    .boton-entrenar:hover { transform: translateY(-2px); }

    /* Sesion abierta: un punto que respira, no una alarma. */
    .pulso { animation: latir 2.4s ease-in-out infinite; }
    @keyframes latir {
      0%, 100% { opacity: 1;   transform: scale(1); }
      50%      { opacity: .5;  transform: scale(0.85); }
    }

    @media (prefers-reduced-motion: reduce) {
      .boton-entrenar { transition: none; }
      .boton-entrenar:hover { transform: none; }
      .pulso { animation: none; }
    }
  `]
})
export class BottomNav {

  navItems = NAV_ITEMS;
  siguiente = inject(NextWorkoutService);

  entrenar(): void {
    this.siguiente.ir();
  }
}
