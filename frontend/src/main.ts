/*
 * zone.js NO se importa aqui: va en `polyfills` de angular.json.
 *
 * El builder carga los polyfills en un paquete aparte que se ejecuta ANTES que
 * el codigo de la aplicacion, y zone.js necesita exactamente eso para parchear
 * setTimeout, XMLHttpRequest y los eventos antes de que nadie guarde una
 * referencia a los originales. Importandolo desde aqui, el pre-empaquetado del
 * servidor de desarrollo lo dejaba sin efecto: Zone existia pero no parcheaba
 * nada, asi que Angular no se enteraba de que una respuesta HTTP habia llegado
 * y la pantalla se quedaba en "Creando tu rutina" con la rutina ya creada.
 */
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
