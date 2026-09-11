import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';
import { 
  LucideCamera, LucidePlus, LucideMaximize, LucideChevronDown, 
  LucideActivity, LucideFlame, LucideTrash2 
} from '@lucide/angular';

@Component({
  selector: 'app-progress-photos-gallery',
  standalone: true,
  imports: [
    CommonModule, FormsModule, LucideCamera, LucidePlus, LucideMaximize, 
    LucideChevronDown, LucideActivity, LucideFlame, LucideTrash2
  ],
  template: `
    <!-- Segunda fila de la tarjeta "Mi cuerpo": comparte borde con la de arriba. -->
    <button
      type="button" (click)="isOpen = true"
      class="flex w-full items-center gap-4 rounded-b-2xl border border-border-custom bg-surface p-4
             text-left cursor-pointer transition-colors hover:bg-surface-alto"
    >
      <span class="rounded-xl bg-accent/10 p-2">
        <svg lucideCamera class="h-5 w-5 text-accent"></svg>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block font-bold text-text-primary">Progreso visual</span>
        <span class="block text-sm text-subtle">
          {{ photos.length ? (photos.length === 1 ? '1 foto guardada' : photos.length + ' fotos guardadas') : 'Todavía no has subido ninguna foto' }}
        </span>
      </span>
      <svg class="h-5 w-5 shrink-0 text-faint" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
    </button>

    <!-- Overlay -->
    <div 
      *ngIf="isOpen"
      @fade
      class="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
      (click)="isOpen = false"
    ></div>

    <!-- Bottom Sheet -->
    <div 
      *ngIf="isOpen"
      @slideUp
      class="fixed inset-x-0 bottom-0 z-[70] bg-canvas border-t border-border-custom rounded-t-[32px] shadow-sheet flex flex-col max-h-[95vh]"
    >
      <div class="pt-4 pb-2 bg-surface/50 rounded-t-[32px] shrink-0 border-b border-border-custom">
        <!-- Drag Handle -->
        <div class="w-12 h-1.5 bg-border-custom rounded-full mx-auto mb-4"></div>
        <div class="flex items-center justify-between px-6 pb-2">
          <h3 class="font-bold text-white text-lg m-0">Progreso Visual</h3>
          <div class="flex items-center gap-3">
            <!--
              Antes este boton no tenia (click): abrias "Progreso Visual" y no
              habia forma de anadir una foto desde aqui. Manda a la hoja de datos
              corporales, que es la que ya sabe subirla.
            -->
            <button type="button" (click)="anadirFoto.emit(); isOpen = false"
                    aria-label="Añadir foto"
                    class="bg-accent/20 text-accent hover:bg-accent/30 p-2 rounded-xl transition-colors border-0 cursor-pointer">
              <svg lucidePlus class="w-5 h-5"></svg>
            </button>
            <button 
              (click)="isOpen = false"
              class="p-2 text-muted hover:text-white transition-colors bg-surface rounded-full border-0 cursor-pointer"
            >
              <span class="font-bold text-xl leading-none">&times;</span>
            </button>
          </div>
        </div>
      </div>

      <div class="p-6 overflow-y-auto">
        <div class="space-y-6">
          
          <!-- Controls -->
          <div class="flex flex-col gap-4 mb-4">
            <div class="flex items-center justify-between gap-4">
              <!--
                Aqui habia un filtro por angulo (frontal / perfil / espalda).
                Se ha quitado porque no filtraba nada: todas las fotos se
                guardaban con angulo "frontal", asi que elegir "perfil" siempre
                respondia "no hay foto". Un control que miente es peor que no
                tenerlo. Si algun dia se guarda el angulo de verdad, vuelve.
              -->
              <p class="m-0 text-sm text-subtle">
                {{ photos.length }} {{ photos.length === 1 ? 'foto' : 'fotos' }}
              </p>

              <button 
                (click)="isCompareMode = !isCompareMode"
                class="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all shrink-0 mb-2 border-0 cursor-pointer"
                [ngClass]="isCompareMode ? 'bg-accent text-white shadow-accent' : 'bg-surface text-muted hover:bg-surface/80 hover:text-white'"
              >
                <svg lucideMaximize class="w-5 h-5"></svg>
                {{ isCompareMode ? 'Ver Galería' : 'Comparar' }}
              </button>
            </div>
          </div>

          <!-- Comparator Mode -->
          <div *ngIf="isCompareMode" @fade class="grid grid-cols-2 gap-4">
            <!-- Left Photo -->
            <div class="space-y-3">
              <div class="relative">
                <select 
                  [(ngModel)]="compareDate1"
                  class="w-full appearance-none bg-surface border border-border-custom rounded-2xl p-4 pr-12 text-white font-black text-sm focus:border-accent focus:outline-none transition-colors shadow-sm cursor-pointer"
                >
                  <option *ngFor="let d of uniqueDates" [value]="d">{{ d }}</option>
                </select>
                <svg lucideChevronDown class="w-5 h-5 text-accent absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"></svg>
              </div>
              
              <div class="aspect-[3/4] bg-canvas rounded-2xl overflow-hidden border border-border-custom relative">
                <img *ngIf="comp1Photo" [src]="comp1Photo.url" alt="Progreso" class="w-full h-full object-cover" />
                <div *ngIf="!comp1Photo" class="w-full h-full flex items-center justify-center text-faint text-xs text-center p-4">
                  Sin foto ese día
                </div>
              </div>

              <div *ngIf="comp1Photo" class="bg-canvas rounded-xl p-3 border border-border-custom flex flex-col gap-2">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-1.5 text-muted">
                    <svg lucideActivity class="w-4 h-4"></svg>
                    <span class="text-xs font-bold uppercase">Peso</span>
                  </div>
                  <span class="text-sm font-black text-white">{{ comp1Photo.weight }} kg</span>
                </div>
              </div>
            </div>

            <!-- Right Photo -->
            <div class="space-y-3">
              <div class="relative">
                <select 
                  [(ngModel)]="compareDate2"
                  class="w-full appearance-none bg-surface border border-border-custom rounded-2xl p-4 pr-12 text-white font-black text-sm focus:border-accent focus:outline-none transition-colors shadow-sm cursor-pointer"
                >
                  <option *ngFor="let d of uniqueDates" [value]="d">{{ d }}</option>
                </select>
                <svg lucideChevronDown class="w-5 h-5 text-accent absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"></svg>
              </div>
              
              <div class="aspect-[3/4] bg-canvas rounded-2xl overflow-hidden border border-border-custom relative">
                <img *ngIf="comp2Photo" [src]="comp2Photo.url" alt="Progreso" class="w-full h-full object-cover" />
                <div *ngIf="!comp2Photo" class="w-full h-full flex items-center justify-center text-faint text-xs text-center p-4">
                  Sin foto ese día
                </div>
              </div>

              <div *ngIf="comp2Photo" class="bg-canvas rounded-xl p-3 border border-border-custom flex flex-col gap-2">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-1.5 text-muted">
                    <svg lucideActivity class="w-4 h-4"></svg>
                    <span class="text-xs font-bold uppercase">Peso</span>
                  </div>
                  <span class="text-sm font-black text-white">{{ comp2Photo.weight }} kg</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Gallery Mode -->
          <div *ngIf="!isCompareMode" @fade class="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div *ngFor="let p of filteredPhotos" class="relative group rounded-xl overflow-hidden aspect-[3/4] border border-border-custom bg-canvas">
              <img [src]="p.url" [alt]="'Foto de progreso del ' + (p.date || '')" loading="lazy" class="w-full h-full object-cover" />
              <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end">
                <span class="text-white font-bold text-sm">{{ p.taken_at }}</span>
                <span class="text-muted text-xs">{{ p.weight }} kg</span>
              </div>
              <button 
                class="absolute top-2 right-2 bg-black/60 p-1.5 rounded-lg text-danger opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:bg-black border-0 cursor-pointer"
              >
                <svg lucideTrash2 class="w-4 h-4"></svg>
              </button>
            </div>
            
            <div *ngIf="filteredPhotos.length === 0" class="col-span-full py-8 text-center text-subtle text-sm border border-dashed border-border-custom rounded-xl">
              Todavía no hay fotos. Toca + y sube la primera: dentro de unos meses vas a querer tenerla.
            </div>
          </div>

        </div>
      </div>
    </div>
  `,
  animations: [
    trigger('fade', [
      transition(':enter', [style({ opacity: 0 }), animate('0.3s', style({ opacity: 1 }))]),
      transition(':leave', [animate('0.3s', style({ opacity: 0 }))])
    ]),
    trigger('slideUp', [
      transition(':enter', [style({ transform: 'translateY(100%)' }), animate('0.3s cubic-bezier(0.175, 0.885, 0.32, 1.2)', style({ transform: 'translateY(0)' }))]),
      transition(':leave', [animate('0.3s cubic-bezier(0.4, 0.0, 0.2, 1)', style({ transform: 'translateY(100%)' }))])
    ])
  ]
})
export class ProgressPhotosGallery {
  @Input() photos: any[] = [];

  /** Pide abrir la hoja de datos corporales, que es donde se sube la foto. */
  @Output() anadirFoto = new EventEmitter<void>();

  isOpen = false;
  isCompareMode = false;
  
  compareDate1 = '';
  compareDate2 = '';

  get uniqueDates() {
    return [...new Set(this.photos.map(p => p.taken_at))].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  }

  get filteredPhotos() {
    return this.photos;
  }

  get comp1Photo() {
    return this.photos.find(p => p.taken_at === this.compareDate1);
  }

  get comp2Photo() {
    return this.photos.find(p => p.taken_at === this.compareDate2);
  }
}
