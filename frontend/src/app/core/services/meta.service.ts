import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

/** Metadatos de una pantalla, declarados en `data` de cada ruta. */
export interface MetadatosRuta {
  titulo: string;
  descripcion: string;
  /** Las pantallas privadas no deben aparecer en buscadores. */
  noIndexar?: boolean;
}

/**
 * Mantiene <title> y las etiquetas meta al día en cada navegación.
 *
 * Antes toda la app compartía el <title>Frontend</title> del index.html: la
 * misma pestaña, el mismo marcador y la misma vista previa al compartir para
 * cualquier pantalla.
 */
@Injectable({ providedIn: 'root' })
export class MetaService {

  /**
   * El origen se lee del navegador, no se escribe aqui.
   *
   * Antes habia un dominio fijo con un comentario que decia «cambiar al
   * desplegar», que es justo lo que no se cambia: la app sirve desde una URL
   * de DuckDNS y desde localhost, y en las dos anunciaba como canonica una
   * direccion de otro sitio. Con el origen real, la vista previa al compartir
   * y la etiqueta canonica apuntan siempre a donde de verdad esta servida, y
   * no hay nada que recordar en cada despliegue.
   */
  private static get base(): string {
    return document.location.origin;
  }
  private static readonly MARCA = 'NexLift';

  private title = inject(Title);
  private meta = inject(Meta);

  aplicar(datos: MetadatosRuta, url: string): void {
    // La marca al final: en una pestaña estrecha se ve primero lo que distingue
    // a esta pantalla, no el nombre repetido en todas.
    const titulo = `${datos.titulo} · ${MetaService.MARCA}`;
    const canonica = `${MetaService.base}${url.split('?')[0]}`;

    this.title.setTitle(titulo);
    this.meta.updateTag({ name: 'description', content: datos.descripcion });

    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: datos.descripcion });
    this.meta.updateTag({ property: 'og:url', content: canonica });
    this.meta.updateTag({ property: 'og:image', content: `${MetaService.base}/img/og-image.png` });

    this.meta.updateTag({ name: 'twitter:title', content: titulo });
    this.meta.updateTag({ name: 'twitter:description', content: datos.descripcion });
    // Tambien la de Twitter: la del index.html lleva el dominio escrito a mano
    // y se quedaria apuntando fuera.
    this.meta.updateTag({ name: 'twitter:image', content: `${MetaService.base}/img/og-image.png` });

    this.actualizarCanonica(canonica);

    if (datos.noIndexar) {
      this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    } else {
      this.meta.removeTag("name='robots'");
    }
  }

  private actualizarCanonica(href: string): void {
    let enlace = document.querySelector<HTMLLinkElement>("link[rel='canonical']");
    if (!enlace) {
      enlace = document.createElement('link');
      enlace.setAttribute('rel', 'canonical');
      document.head.appendChild(enlace);
    }
    enlace.setAttribute('href', href);
  }
}
