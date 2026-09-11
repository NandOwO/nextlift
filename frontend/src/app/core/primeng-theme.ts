import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * Tema de PrimeNG enganchado a los tokens de la app.
 *
 * Aura sale de fábrica con el primario en verde esmeralda y sus propias
 * superficies en gris zinc. Los diálogos de confirmación y los avisos salían
 * con ese verde sobre una app naranja: eran lo único de otra marca en toda la
 * pantalla.
 *
 * En vez de copiar la paleta a mano, cada valor apunta al token de
 * `styles.css` (`rgb(var(--accent))`). Así los componentes de PrimeNG siguen
 * a la app en los dos esquemas y, si un día cambia el naranja, cambian con
 * él sin tocar esto.
 *
 * Los tokens de la app guardan los canales sueltos ("255 87 34"), por eso la
 * sintaxis `rgb(var(--x) / alpha)`: es la forma moderna que admite alfa sin
 * envolver nada.
 */
const acento = (alpha?: number) =>
  alpha === undefined ? 'rgb(var(--accent))' : `rgb(var(--accent) / ${alpha})`;

const superficie = (token: string) => `rgb(var(--${token}))`;

/**
 * PrimeNG pide una escala de 50 a 950 para el primario. Los estados
 * intermedios (hover, activo, foco) los fija abajo por esquema; la escala
 * solo tiene que existir y ser del mismo color para que nada salga verde.
 */
const escalaAcento = Object.fromEntries(
  [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map(n => [n, acento()])
);

export const NexLiftPreset = definePreset(Aura, {
  semantic: {
    primary: escalaAcento,
    colorScheme: {
      light: {
        primary: {
          color: acento(),
          contrastColor: '#ffffff',
          hoverColor: acento(0.88),
          activeColor: acento(0.8)
        },
        surface: {
          0: superficie('surface'),
          50: superficie('surface-alto'),
          100: superficie('surface-alto'),
          200: superficie('border-custom'),
          300: superficie('border-custom'),
          // Los grises de texto de PrimeNG (500-700) se quedan como en Aura.
          950: superficie('text-primary')
        }
      },
      dark: {
        primary: {
          color: acento(),
          // Texto oscuro sobre naranja: el mismo contraste que el botón de
          // entrenar de la barra inferior.
          contrastColor: superficie('canvas'),
          hoverColor: acento(0.88),
          activeColor: acento(0.8)
        },
        surface: {
          0: superficie('text-primary'),
          // 700-950 son las que usan diálogo, aviso y sus bordes en oscuro.
          700: superficie('border-custom'),
          800: superficie('surface-alto'),
          900: superficie('surface'),
          950: superficie('canvas')
        }
      }
    }
  }
});
