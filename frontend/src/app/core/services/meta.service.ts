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

  /** Cambiar por el dominio real al desplegar. */
  private static readonly BASE = 'https://nexlift.app';
  private static readonly MARCA = 'NexLift';
  private static readonly IMAGEN = `${MetaService.BASE}/img/og-image.png`;

  private title = inject(Title);
  private meta = inject(Meta);

  aplicar(datos: MetadatosRuta, url: string): void {
    // La marca al final: en una pestaña estrecha se ve primero lo que distingue
    // a esta pantalla, no el nombre repetido en todas.
    const titulo = `${datos.titulo} · ${MetaService.MARCA}`;
    const canonica = `${MetaService.BASE}${url.split('?')[0]}`;

    this.title.setTitle(titulo);
    this.meta.updateTag({ name: 'description', content: datos.descripcion });

    this.meta.updateTag({ property: 'og:title', content: titulo });
    this.meta.updateTag({ property: 'og:description', content: datos.descripcion });
    this.meta.updateTag({ property: 'og:url', content: canonica });
    this.meta.updateTag({ property: 'og:image', content: MetaService.IMAGEN });

    this.meta.updateTag({ name: 'twitter:title', content: titulo });
    this.meta.updateTag({ name: 'twitter:description', content: datos.descripcion });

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
