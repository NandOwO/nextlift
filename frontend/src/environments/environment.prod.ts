/**
 * Producción: la web y la app empaquetada.
 *
 * La API va en ruta relativa a propósito. En el NAS, front y API comparten
 * dominio (nginx sirve `/` y reenvía `/api` al backend), así que `/api` vale
 * tal cual y no hay CORS. Capacitor es el único caso en que el front NO vive
 * en ese dominio: ahí `capacitor.config.ts` fija la URL absoluta.
 */
export const environment = {
  production: true,
  apiUrl: '/api'
};
