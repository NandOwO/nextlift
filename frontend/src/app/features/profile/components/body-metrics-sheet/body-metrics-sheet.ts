import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { trigger, transition, style, animate } from '@angular/animations';
import { LucideX, LucideLoader2 } from '@lucide/angular';
import { UnitsService } from '../../../../core/services/units.service';

@Component({
  selector: 'app-body-metrics-sheet',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideX, LucideLoader2],
  template: `
    <!-- Overlay -->
    <div 
      *ngIf="isOpen"
      @fade
      class="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
      (click)="close.emit()"
    ></div>

    <!-- Sheet -->
    <div 
      *ngIf="isOpen"
      @slideUp
      class="fixed inset-x-0 bottom-0 z-[70] bg-canvas border-t border-border-custom rounded-t-[32px] shadow-sheet flex flex-col max-h-[90vh]"
    >
      <div class="pt-4 pb-2 bg-surface/50 rounded-t-[32px] shrink-0">
        <!-- Drag Handle -->
        <div class="w-12 h-1.5 bg-border-custom rounded-full mx-auto mb-4"></div>
        <div class="flex items-center justify-between px-6 pb-2">
          <h3 class="font-bold text-white text-lg m-0">Mis Datos Corporales</h3>
          <button 
            (click)="close.emit()"
            class="p-2 text-muted hover:text-white transition-colors bg-surface rounded-full border-0 cursor-pointer"
          >
            <svg lucideX class="w-5 h-5"></svg>
          </button>
        </div>
      </div>

      <div class="p-6 overflow-y-auto space-y-8">
        
        <!-- Evolución del peso -->
        <div class="space-y-4">
          <div class="flex items-baseline justify-between">
            <h4 class="m-0 text-2xs font-bold uppercase tracking-[0.14em] text-subtle">Peso corporal</h4>
            <span *ngIf="variacion" class="text-sm tabular-nums"
                  [class.text-success]="variacion.startsWith('-')"
                  [class.text-subtle]="!variacion.startsWith('-')">{{ variacion }}</span>
          </div>

          <p *ngIf="puntos.length < 2"
             class="m-0 rounded-xl border border-border-custom bg-surface/50 px-4 py-6 text-center text-sm text-subtle">
            Con dos pesos registrados aparecerá aquí tu evolución.
          </p>

          <!--
            Dibujada a mano, no con Chart.js.

            La libreria pesaba 204 kB y ademas entraba en el paquete inicial
            (app.routes.ts importaba ng2-charts en su primera linea), asi que
            toda la app cargaba 62 kB comprimidos en cada arranque por esta
            unica grafica, que vive dentro de una hoja de Perfil. Son cuatro
            puntos y una linea; no compensa.
          -->
          <div *ngIf="puntos.length >= 2"
               class="w-full rounded-xl border border-border-custom bg-surface p-4">
            <svg viewBox="0 0 300 110" class="block w-full" role="img"
                 [attr.aria-label]="'Evolución de tu peso corporal en ' + unidades.unidadPeso()">
              <defs>
                <linearGradient id="areaPeso" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stop-color="rgb(var(--accent))" stop-opacity="0.30"/>
                  <stop offset="65%"  stop-color="rgb(var(--accent))" stop-opacity="0.10"/>
                  <stop offset="100%" stop-color="rgb(var(--accent))" stop-opacity="0.04"/>
                </linearGradient>
              </defs>

              <line *ngFor="let y of [20, 60, 100]" x1="0" [attr.y1]="y" x2="300" [attr.y2]="y"
                    stroke="rgb(var(--border-custom) / 0.6)" stroke-width="1" stroke-dasharray="3 5"/>

              <path [attr.d]="rutaArea" fill="url(#areaPeso)" stroke="none"/>
              <path class="linea" [attr.d]="rutaLinea" fill="none" stroke="rgb(var(--accent))"
                    stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>

              <circle *ngIf="ultimoPunto as p" [attr.cx]="p.x" [attr.cy]="p.y" r="4.5"
                      fill="rgb(var(--accent))" stroke="rgb(var(--surface))" stroke-width="2"/>
            </svg>

            <div class="mt-1 flex justify-between text-2xs text-faint">
              <span>{{ fechaCorta(puntos[0].loggedDate) }}</span>
              <span>{{ fechaCorta(puntos[puntos.length - 1].loggedDate) }}</span>
            </div>
          </div>
        </div>

        <hr class="border-border-custom" />

        <!-- Section: Record New Weight -->
        <div class="space-y-4">
          <h4 class="text-sm font-bold text-white uppercase tracking-wider m-0">Registrar Progreso Hoy</h4>
          <form (submit)="handleSaveWeight($event)" class="space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-bold text-muted uppercase tracking-wider mb-2 ml-2">Peso ({{ unidades.unidadPeso() }})</label>
                <input 
                  type="number" step="0.1" inputmode="decimal" required
                  [min]="unidades.esImperial() ? 66 : 30" [max]="unidades.esImperial() ? 660 : 300"
                  [(ngModel)]="newWeight" name="newWeight"
                  [placeholder]="unidades.esImperial() ? 'Ej: 165' : 'Ej: 75.5'"
                  class="w-full bg-surface border border-border-custom rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-muted uppercase tracking-wider mb-2 ml-2">Fecha</label>
                <input 
                  type="date" required
                  [(ngModel)]="date" name="date"
                  class="w-full bg-surface border border-border-custom rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent"
                />
              </div>
            </div>
            
            <div>
               <label class="block text-xs font-bold text-muted uppercase tracking-wider mb-2 ml-2">Foto (Opcional)</label>
               <input 
                 type="file" accept="image/*"
                 (change)="onFileSelected($event)"
                 class="w-full bg-surface border border-border-custom rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent"
               />
            </div>

            <button
              type="submit"
              [disabled]="isPending || !newWeight"
              class="w-full bg-accent/20 text-accent border border-accent/30 font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:bg-accent/30 active:scale-95 transition-all disabled:opacity-50 border-0 cursor-pointer"
            >
              <svg *ngIf="isPending" lucideLoader2 class="w-5 h-5 animate-spin"></svg>
              {{ isPending ? 'Guardando...' : 'Registrar Progreso' }}
            </button>
          </form>
        </div>

        <hr class="border-border-custom" />

        <!-- Section: Base Settings -->
        <div class="space-y-4 pb-10">
          <h4 class="text-sm font-bold text-white uppercase tracking-wider m-0">Ajustes Base</h4>
          <form (submit)="handleSaveBase($event)" class="space-y-5">
            <div class="grid grid-cols-2 gap-4">
              <div class="col-span-2">
                <label class="block text-xs font-bold text-muted uppercase tracking-wider mb-2 ml-2">Estatura (cm)</label>
                <input 
                  type="number" step="0.1"
                  [(ngModel)]="height" name="height"
                  placeholder="Ej: 178"
                  class="w-full bg-surface border border-border-custom rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label class="flex justify-between text-xs font-bold text-muted uppercase tracking-wider mb-2 ml-2">
                  <span>Edad</span>
                  <span class="text-accent">{{ age || 25 }} años</span>
                </label>
                <input 
                  type="range" min="12" max="100"
                  [(ngModel)]="age" name="age"
                  class="w-full h-2 bg-surface rounded-lg appearance-none cursor-pointer accent-accent"
                />
              </div>
              <div>
                <label class="block text-xs font-bold text-muted uppercase tracking-wider mb-2 ml-2">Sexo</label>
                <select 
                  [(ngModel)]="sex" name="sex"
                  class="w-full bg-surface border border-border-custom rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent appearance-none"
                >
                  <option value="masculino">Masculino</option>
                  <option value="femenino">Femenino</option>
                </select>
              </div>
              <div class="col-span-2">
                <label class="block text-xs font-bold text-muted uppercase tracking-wider mb-2 ml-2">Nivel de Actividad</label>
                <select 
                  [(ngModel)]="activity" name="activity"
                  class="w-full bg-surface border border-border-custom rounded-xl px-4 py-3 text-white focus:outline-none focus:border-accent appearance-none"
                >
                  <option value="sedentario">Sedentario (Trabajo de oficina)</option>
                  <option value="ligero">Ligero (1-3 días entreno/sem)</option>
                  <option value="moderado">Moderado (3-5 días/sem)</option>
                  <option value="activo">Activo (6-7 días/sem)</option>
                  <option value="muy_activo">Muy Activo (Atleta/Trabajo físico)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              [disabled]="isPending"
              class="w-full bg-accent text-white font-black py-4 rounded-xl flex items-center justify-center gap-2 shadow-accent hover:bg-accent/90 active:scale-95 transition-all disabled:opacity-50 border-0 cursor-pointer"
            >
              <svg *ngIf="isPending" lucideLoader2 class="w-5 h-5 animate-spin"></svg>
              {{ isPending ? 'Guardando...' : 'Guardar Ajustes' }}
            </button>
          </form>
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
export class BodyMetricsSheet {
  @Input() isOpen = false;
  @Input() initialWeight = 75;
  @Input() height = 175;
  @Input() age = 25;
  @Input() sex = 'masculino';
  @Input() activity = 'moderado';

  @Output() close = new EventEmitter<void>();
  @Output() saveSettings = new EventEmitter<any>();
  @Output() saveMetric = new EventEmitter<any>();

  isPending = false;
  newWeight = '';
  date = new Date().toISOString().split('T')[0];
  selectedFile: File | null = null;

  /**
   * El historial real, de mas reciente a mas antiguo (asi lo devuelve la API).
   *
   * Antes esta grafica mostraba una serie inventada a mano
   * (`[78, 77.2, 76.5, 75.8, 75]` con fechas de junio): bonita, y una mentira
   * en la cara de quien se pesa cada semana. Luego leia body_metrics, que era
   * la tabla equivocada: desde la V5 el peso vive solo en weight_logs, uno por
   * dia, y es lo que lee tambien la pantalla de inicio.
   */
  @Input() set historial(v: Array<{ loggedDate: string; weight: number }> | null) {
    this.puntos = [...(v ?? [])].sort((a, b) => a.loggedDate.localeCompare(b.loggedDate));
    this.montarGrafica();
  }

  puntos: Array<{ loggedDate: string; weight: number }> = [];

  /** Kilos o libras. Lo guardado sigue siendo metrico pase lo que pase. */
  unidades = inject(UnitsService);
  variacion = '';

  /** Coordenadas de la linea, en el sistema de 300x110 del SVG. */
  coordenadas: { x: number; y: number }[] = [];
  rutaLinea = '';
  rutaArea = '';
  ultimoPunto: { x: number; y: number } | null = null;

  /**
   * Traza la curva.
   *
   * La escala vertical se ajusta al rango real con un margen del 10 %. Desde
   * cero, bajar de 78 a 76 kilos saldria como una raya plana pegada al techo:
   * el progreso de un mes se volveria invisible.
   */
  private montarGrafica() {
    if (this.puntos.length < 2) {
      this.variacion = '';
      this.coordenadas = [];
      this.rutaLinea = '';
      this.rutaArea = '';
      this.ultimoPunto = null;
      return;
    }

    const valores = this.puntos.map(m => this.unidades.peso(m.weight) ?? 0);
    const delta = valores[valores.length - 1] - valores[0];
    this.variacion = `${delta > 0 ? '+' : ''}${delta.toFixed(1)} ${this.unidades.unidadPeso()}`;

    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const margen = (max - min) * 0.1 || 1;
    const suelo = min - margen;
    const techo = max + margen;

    this.coordenadas = valores.map((v, i) => ({
      x: Math.round((i / (valores.length - 1)) * 296) + 2,
      y: Math.round(105 - ((v - suelo) / (techo - suelo)) * 100)
    }));

    this.rutaLinea = this.coordenadas
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

    const c = this.coordenadas;
    this.rutaArea = `M ${c[0].x} 110 `
      + c.map(p => `L ${p.x} ${p.y}`).join(' ')
      + ` L ${c[c.length - 1].x} 110 Z`;

    this.ultimoPunto = c[c.length - 1];
  }

  fechaCorta(iso?: string): string {
    if (!iso) return '';
    // Mediodia para que una fecha suelta no se desplace un dia por zona horaria.
    return new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  }

  onFileSelected(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.selectedFile = file;
    }
  }

  handleSaveWeight(e: Event) {
    e.preventDefault();
    if (!this.newWeight) return;
    this.isPending = true;
    
    // Se convierte aqui, en el ultimo punto antes de salir del componente: lo
    // que viaja hacia arriba ya son kilos.
    const kg = this.unidades.pesoAMetrico(parseFloat(this.newWeight));
    if (kg === null) { this.isPending = false; return; }

    this.saveMetric.emit({
      weight: kg,
      date: this.date,
      file: this.selectedFile
    });
    
    // reset form (we rely on parent to pass updated props if needed)
    setTimeout(() => {
      this.isPending = false;
      this.newWeight = '';
      this.selectedFile = null;
    }, 500);
  }

  handleSaveBase(e: Event) {
    e.preventDefault();
    this.isPending = true;
    setTimeout(() => {
      this.isPending = false;
      this.saveSettings.emit({
        weight: this.initialWeight,
        height: this.height,
        age: this.age,
        sex: this.sex,
        activity: this.activity
      });
      this.close.emit();
    }, 500);
  }
}
