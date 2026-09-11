/**
 * Lenguaje visual común de las gráficas.
 *
 * Existe por dos motivos. El primero es de sistema: cada gráfica traía sus
 * propios hexadecimales (`#FF5028`, `#333`, `#808080`), así que no seguían los
 * tokens del tema y en modo claro pintaban gris sobre blanco. Aquí los colores
 * salen de las variables CSS, una sola vez y para todas.
 *
 * El segundo es de forma. Una gráfica de progreso no necesita ejes completos,
 * leyenda ni rejilla cuadriculada: son una sola serie y lo único que hay que ver
 * es la pendiente y dónde estás ahora. Todo lo demás es ruido que compite con el
 * dato. De ahí las reglas: rejilla horizontal tenue, sin eje vertical, relleno
 * en degradado que da cuerpo a la línea, y el último punto marcado.
 */

/** Lee un token del tema. Devuelve la terna "r g b" que usa Tailwind. */
function token(nombre: string, reserva: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  return v || reserva;
}

/** Un token como color CSS, opcionalmente con alfa. */
export function tinta(nombre: string, alfa = 1): string {
  const reservas: Record<string, string> = {
    '--accent': '255 80 40',
    '--text-primary': '220 220 220',
    '--text-secondary': '156 163 175',
    '--border-custom': '60 60 60',
    '--surface': '40 40 40',
    '--canvas': '20 20 20',
    '--success': '74 222 128',
    '--danger': '248 113 113'
  };
  const rgb = token(nombre, reservas[nombre] ?? '128 128 128');
  return alfa >= 1 ? `rgb(${rgb})` : `rgb(${rgb} / ${alfa})`;
}

/**
 * Degradado vertical bajo la línea.
 *
 * Chart.js quiere un CanvasGradient real, y solo se puede construir con el
 * contexto del lienzo ya montado. Cuando todavía no existe —primer render, o un
 * lienzo de altura cero— se devuelve un color plano: es peor, pero se ve.
 */
export function degradadoBajoLinea(
  ctx: CanvasRenderingContext2D | null | undefined,
  alto: number,
  color = '--accent'
): CanvasGradient | string {
  if (!ctx || alto <= 0) {
    return tinta(color, 0.14);
  }
  const g = ctx.createLinearGradient(0, 0, 0, alto);
  // El suelo no llega a cero: con una serie descendente, el area de la derecha
  // es delgada y con alfa 0 desaparecia entera, dejando un manchon solo a la
  // izquierda en vez de un area bajo toda la curva.
  g.addColorStop(0, tinta(color, 0.30));
  g.addColorStop(0.65, tinta(color, 0.10));
  g.addColorStop(1, tinta(color, 0.04));
  return g;
}

/** Cómo se ve un aviso flotante. Igual en todas las gráficas. */
function emergente() {
  return {
    backgroundColor: tinta('--surface'),
    titleColor: tinta('--text-primary'),
    bodyColor: tinta('--accent'),
    borderColor: tinta('--border-custom'),
    borderWidth: 1,
    padding: 10,
    cornerRadius: 10,
    displayColors: false,
    titleFont: { size: 11, weight: 'normal' as const },
    bodyFont: { size: 13, weight: 'bold' as const }
  };
}

/** Ticks del eje horizontal: pequeños y apagados, son referencia, no contenido. */
function ejeX(mostrar = true) {
  return {
    display: mostrar,
    grid: { display: false },
    border: { display: false },
    ticks: {
      color: tinta('--text-secondary'),
      font: { size: 10 },
      maxRotation: 0,
      autoSkipPadding: 12
    }
  };
}

/**
 * Eje vertical: solo la rejilla, sin números.
 *
 * Los kilos exactos los da el aviso flotante al tocar. Una columna de cifras a
 * la izquierda roba un tercio del ancho en un móvil y casi nadie la lee.
 *
 * `desdeCero` es la decisión importante y depende de qué se mide:
 *
 * - **Volumen**: sí. Es una cantidad acumulada y media barra tiene que
 *   significar la mitad de trabajo.
 * - **Peso corporal o 1RM**: no. Nadie pesa cero. Con la escala desde cero, ir
 *   de 78,4 a 76,6 kg sale como una raya plana pegada al techo sobre un bloque
 *   de color, y el progreso de un mes se vuelve invisible. Ajustada al rango
 *   real, se ve la pendiente, que es justo lo que se venía a mirar.
 */
function ejeY(mostrarRejilla = true, desdeCero = false) {
  return {
    display: mostrarRejilla,
    beginAtZero: desdeCero,
    grace: desdeCero ? 0 : '12%',
    grid: {
      color: tinta('--border-custom', 0.5),
      drawTicks: false
    },
    border: { display: false, dash: [3, 5] },
    ticks: { display: false }
  };
}

/** Opciones comunes: sin leyenda, sin relación de aspecto fija, animación corta. */
function base() {
  return {
    maintainAspectRatio: false,
    responsive: true,
    interaction: { mode: 'index' as const, intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: emergente()
    },
    animation: { duration: 500, easing: 'easeOutQuart' as const }
  };
}

export function opcionesLinea(sufijo = 'kg', mostrarEjeX = true) {
  return {
    ...base(),
    plugins: {
      ...base().plugins,
      tooltip: {
        ...emergente(),
        callbacks: {
          label: (c: { parsed: { y: number } }) => `${Math.round(c.parsed.y)} ${sufijo}`
        }
      }
    },
    scales: { x: ejeX(mostrarEjeX), y: ejeY(true, false) }
  };
}

export function opcionesBarra(sufijo = 'kg') {
  return {
    ...base(),
    plugins: {
      ...base().plugins,
      tooltip: {
        ...emergente(),
        callbacks: {
          label: (c: { parsed: { y: number } }) => `${Math.round(c.parsed.y)} ${sufijo}`
        }
      }
    },
    scales: { x: ejeX(true), y: ejeY(true, true) }
  };
}

/**
 * Serie de línea con área.
 *
 * El último punto va marcado y el resto ocultos: en una serie de progreso lo que
 * se busca primero es "dónde estoy ahora", y una fila de puntos idénticos no lo
 * dice. Los intermedios aparecen al pasar por encima.
 */
export function serieLinea(datos: number[], ctx?: CanvasRenderingContext2D | null, alto = 160) {
  const ultimo = datos.length - 1;
  return {
    data: datos,
    fill: true,
    borderColor: tinta('--accent'),
    backgroundColor: degradadoBajoLinea(ctx, alto),
    borderWidth: 2.5,
    tension: 0.35,
    pointRadius: datos.map((_, i) => (i === ultimo ? 4.5 : 0)),
    pointBackgroundColor: tinta('--accent'),
    pointBorderColor: tinta('--canvas'),
    pointBorderWidth: 2,
    pointHoverRadius: 5,
    pointHitRadius: 16
  };
}

/**
 * Serie de barras.
 *
 * La última en color y las anteriores apagadas: la barra de "ahora" es la que se
 * compara con el resto, y darles a todas el mismo peso obliga a buscarla.
 */
export function serieBarra(datos: number[]) {
  const ultimo = datos.length - 1;
  return {
    data: datos,
    backgroundColor: datos.map((_, i) =>
      i === ultimo ? tinta('--accent') : tinta('--accent', 0.28)),
    hoverBackgroundColor: tinta('--accent'),
    borderRadius: 6,
    borderSkipped: false,
    maxBarThickness: 28
  };
}
