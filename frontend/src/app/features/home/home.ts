import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
})
export class Home implements OnInit, OnDestroy {
  /**
   * Fondos servidos desde el propio dominio y en WebP: pesaban 839 kB entre los
   * tres desde Unsplash y ahora suman 244 kB. Además la app empaquetada tiene
   * que abrir sin conexión, y un CDN externo no lo permite.
   */
  slides = [
    {
      id: 1,
      image: '/img/hero-1.webp',
      title: 'Descubre tu potencial',
      subtitle: 'Lleva tu entrenamiento al siguiente nivel con rutinas personalizadas y seguimiento preciso.'
    },
    {
      id: 2,
      image: '/img/hero-2.webp',
      title: 'Registra tu progreso',
      subtitle: 'Mantén un control total sobre tus series, repeticiones y tiempos de descanso.'
    },
    {
      id: 3,
      image: '/img/hero-3.webp',
      title: 'Alcanza tus metas',
      subtitle: 'Únete a NextLift y transforma tu disciplina en resultados visibles.'
    }
  ];
  currentSlide = 0;
  private timer: any;

  ngOnInit() {
    this.timer = setInterval(() => {
      this.currentSlide = (this.currentSlide + 1) % this.slides.length;
    }, 5000);
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
}
