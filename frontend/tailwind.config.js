/** @type {import('tailwindcss').Config} */

/*
 * SISTEMA VISUAL DE NEXLIFT
 *
 * Este archivo es la única fuente de las escalas. La idea es que las plantillas
 * sigan escribiendo `text-sm`, `rounded-xl` o `shadow-accent` de siempre, pero
 * que detrás haya una decisión y no el valor por defecto de la librería.
 *
 * Colores
 * -------
 * Se declaran como `rgb(var(--x) / <alpha-value>)` y las variables guardan los
 * CANALES sueltos ("20 20 20"), no un hexadecimal. Es la única forma de que
 * Tailwind genere las variantes con opacidad: con `'var(--x)'` a secas, clases
 * como `text-text-primary/70` se escriben pero no producen ninguna regla.
 *
 * El lienzo se llama `canvas` y no `base` porque `base` hacía que Tailwind
 * generase `.text-base`, que ya existe como tamaño de fuente; convivían las dos
 * reglas y ganaba la del color, dejando el texto pintado del color del fondo.
 */
const conAlfa = (variable) => `rgb(var(${variable}) / <alpha-value>)`;

/** Nivel de atenuación sobre el color de texto principal. */
const tinta = (alfa) => `rgb(var(--text-primary) / ${alfa})`;

module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  darkMode: 'class',
  theme: {
    /*
     * ESCALA TIPOGRÁFICA
     *
     * Sustituye a la de Tailwind, no la amplía. Dos motivos:
     *  - Los tamaños grandes necesitan interlineado más ceñido y tracking
     *    negativo. Con los valores por defecto, un titular a 36 px se ve suelto
     *    y blando; es la diferencia entre "texto grande" y "titular".
     *  - Había 39 usos de tamaños a mano (text-[10px], text-[11px],
     *    text-[13px]) porque faltaba un peldaño por debajo de `xs`. Ahora ese
     *    peldaño existe y se llama `2xs`.
     */
    fontSize: {
      '2xs':  ['0.6875rem', { lineHeight: '1.45',  letterSpacing: '0.04em'   }], // 11px · etiquetas, chips
      'xs':   ['0.75rem',   { lineHeight: '1.5',   letterSpacing: '0.01em'   }], // 12px · metadatos
      'sm':   ['0.875rem',  { lineHeight: '1.55'                             }], // 14px · texto secundario
      'base': ['0.96875rem',{ lineHeight: '1.6'                              }], // 15.5px · lectura
      'lg':   ['1.0625rem', { lineHeight: '1.45',  letterSpacing: '-0.005em' }], // 17px · destacado
      'xl':   ['1.25rem',   { lineHeight: '1.35',  letterSpacing: '-0.012em' }], // 20px · título de tarjeta
      '2xl':  ['1.5rem',    { lineHeight: '1.25',  letterSpacing: '-0.018em' }], // 24px · título de sección
      '3xl':  ['1.875rem',  { lineHeight: '1.15',  letterSpacing: '-0.024em' }], // 30px · título de pantalla
      '4xl':  ['2.25rem',   { lineHeight: '1.08',  letterSpacing: '-0.028em' }], // 36px
      '5xl':  ['2.75rem',   { lineHeight: '1.04',  letterSpacing: '-0.032em' }], // 44px · portada
      '6xl':  ['3.5rem',    { lineHeight: '1',     letterSpacing: '-0.035em' }], // 56px
    },

    extend: {
      /*
       * DOS FAMILIAS, EN EJES DISTINTOS
       *
       * Geist lleva todo el texto. Bebas Neue —condensada, solo mayusculas—
       * lleva los titulos y las cifras grandes. Emparejar dos palos secos
       * parecidos no crea jerarquia; una condensada de display contra una
       * neutra de texto, si. Es lo que le da a la app cara de gimnasio en vez
       * de cara de panel de control.
       *
       * Bebas no tiene minusculas ni pesos: usarla por debajo de ~20px o para
       * texto corrido la hace ilegible. Solo display.
       */
      fontFamily: {
        display: ['"Bebas Neue"', 'Impact', 'sans-serif'],

        /*
         * Para volver a la fuente de texto dentro de un bloque en display.
         * Hace falta porque Bebas no tiene minusculas: "36.5 t" sale "36.5 T",
         * y el simbolo de la tonelada en mayuscula esta mal. Lo mismo con "kg".
         */
        body: ['Geist', 'Arial', 'Helvetica', 'sans-serif'],
      },

      colors: {
        canvas: conAlfa('--canvas'),
        surface: conAlfa('--surface'),
        'border-custom': conAlfa('--border-custom'),
        'text-primary': conAlfa('--text-primary'),
        'text-secondary': conAlfa('--text-secondary'),
        accent: conAlfa('--accent'),
        'on-accent': conAlfa('--on-accent'),
        'surface-alto': conAlfa('--surface-alto'),

        /*
         * Segundo acento. El naranja tenia que hacer de marca, de accion y
         * ademas de cifra destacada; con un solo acento o todo grita o todo se
         * apaga. Steel es para lo que informa sin urgir.
         */
        steel: conAlfa('--steel'),
        'steel-dim': conAlfa('--steel-dim'),

        /*
         * Color semantico, separado del acento de marca. El naranja ya hacia de
         * marca, de accion, de icono, de etiqueta y de estado activo; que
         * hiciera tambien de "bien" y "mal" era pedirle demasiado.
         * Se usaban `text-text-success` y `text-text-danger`, que no existian:
         * el texto salia sin color.
         */
        success: conAlfa('--success'),
        danger: conAlfa('--danger'),

        /*
         * TRES NIVELES DE TEXTO, NO SEIS
         *
         * Había seis atenuaciones distintas repartidas por la app (/90 /80 /70
         * /60 /50 /40 /30) sin ningún criterio: el mismo tipo de dato salía a
         * 70 % en una pantalla y a 50 % en otra. Estos tres nombres obligan a
         * decidir *qué es* el texto, no cuánto se atenúa.
         */
        ink: tinta('0.96'),      // contenido principal
        muted: tinta('0.72'),    // apoyo: descripciones, ayudas
        subtle: tinta('0.52'),   // metadatos, etiquetas
        faint: tinta('0.34'),    // marcadores, texto de relleno
      },

      /*
       * RADIOS
       * Se usaban cinco valores distintos casi indistinguibles. Esta rampa
       * mantiene los nombres que ya están en las plantillas pero con saltos
       * perceptibles: control, tarjeta, contenedor, hoja.
       */
      borderRadius: {
        'lg':  '0.625rem',  // 10px · controles pequeños
        'xl':  '0.875rem',  // 14px · campos y botones
        '2xl': '1.125rem',  // 18px · tarjetas
        '3xl': '1.5rem',    // 24px · contenedores y hojas
      },

      /*
       * SOMBRAS CON NOMBRE
       * Había seis variantes del mismo resplandor naranja escritas a mano, todas
       * ligeramente distintas. Además usaban el naranja fijo, así que no
       * seguirían al tema claro. Estas salen del token de acento.
       */
      boxShadow: {
        /*
         * Sombra, no resplandor. Estaba tan alta que sobre el fondo calido el
         * naranja floreaba alrededor del boton y toda la pantalla parecia
         * encendida.
         */
        'accent': '0 6px 18px rgb(var(--accent) / 0.20)',
        'accent-lg': '0 10px 26px rgb(var(--accent) / 0.28)',
        'card': '0 1px 2px rgb(0 0 0 / 0.18)',
        'sheet': '0 -10px 40px rgb(0 0 0 / 0.5)',
      },

      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out forwards',
      }
    },
  },
  plugins: [],
}
