import { Component, Input, OnChanges , inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UnitsService } from '../../../../core/services/units.service';
import { FormsModule } from '@angular/forms';
import { trigger, transition, style, animate, state } from '@angular/animations';
import { LucideChevronDown, LucideAlertCircle, LucideActivity, LucideSave, LucideRefreshCw } from '@lucide/angular';

@Component({
  selector: 'app-body-fat-calculator',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideChevronDown, LucideAlertCircle, LucideActivity, LucideSave, LucideRefreshCw],
  template: `
    <div class="bg-surface border border-border-custom rounded-2xl overflow-hidden mt-4">
      <button 
        (click)="isOpen = !isOpen"
        class="w-full p-4 flex items-center justify-between hover:bg-white/5 active:bg-white/10 transition-colors bg-transparent border-0 cursor-pointer"
      >
        <span class="text-white font-bold text-lg">Calculadora de Grasa Corporal</span>
        <svg lucideChevronDown class="w-5 h-5 text-text-secondary transition-transform" [ngClass]="{'rotate-180': isOpen}"></svg>
      </button>

      <div *ngIf="isOpen" @expandCollapse class="overflow-hidden">
        <div class="p-4 border-t border-border-custom space-y-6">
          
          <div *ngIf="!hasAllMetrics" class="flex items-start gap-3 bg-danger/10 border border-danger/20 p-4 rounded-xl">
            <svg lucideAlertCircle class="w-5 h-5 text-danger shrink-0 mt-0.5"></svg>
            <p class="text-sm text-danger m-0">
              Por favor completa todos tus datos en <strong>"Mis Datos Corporales"</strong> (peso, altura y sexo) para calcular tu porcentaje de grasa.
            </p>
          </div>

          <ng-container *ngIf="hasAllMetrics">
            <!--
              Aviso primero. Esto es el metodo de la Marina de EE.UU.: estima a
              partir de tres circunferencias y su margen de error real ronda
              varios puntos porcentuales. Un numero con un decimal aparenta una
              precision que la formula no tiene.
            -->
            <div class="flex items-start gap-3 rounded-xl border border-dashed border-border-custom
                        bg-canvas/40 p-3">
              <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full
                           bg-steel/15 text-2xs font-black text-steel" aria-hidden="true">i</span>
              <p class="m-0 text-sm leading-relaxed text-muted">
                <strong class="text-text-primary">Es una estimación por circunferencias.</strong>
                Puede desviarse varios puntos de tu porcentaje real. Sirve para seguir
                la tendencia midiendo siempre igual, no para saber tu número exacto.
              </p>
            </div>

            <!-- Inputs Card -->
            <div class="bg-surface border border-border-custom rounded-2xl p-5 space-y-4">
              <div class="bg-canvas border border-border-custom rounded-xl p-3 flex flex-wrap gap-x-4 gap-y-2 items-center justify-center mb-4">
                 <span class="text-sm font-medium text-white">{{ unidades.peso(weight) }} {{ unidades.unidadPeso() }}</span>
                 <span class="text-sm font-medium text-white">{{ unidades.altura(height) }} {{ unidades.unidadAltura() }}</span>
                 <span class="text-sm font-medium text-white capitalize">{{ sex === 'femenino' ? 'Mujer' : 'Hombre' }}</span>
              </div>

              <div class="grid grid-cols-1 gap-6">
                <div>
                  <label class="flex justify-between text-xs text-text-secondary font-bold uppercase mb-2">
                    <span>Cuello</span>
                    <span class="text-white">{{ neck || 38 }} cm</span>
                  </label>
                  <input type="range" min="20" max="80" [(ngModel)]="neck" (ngModelChange)="calculate()" class="w-full h-2 bg-canvas rounded-lg appearance-none cursor-pointer accent-accent" />
                </div>
                <div>
                  <label class="flex justify-between text-xs text-text-secondary font-bold uppercase mb-2">
                    <span>Cintura</span>
                    <span class="text-white">{{ waist || 80 }} cm</span>
                  </label>
                  <input type="range" min="40" max="150" [(ngModel)]="waist" (ngModelChange)="calculate()" class="w-full h-2 bg-canvas rounded-lg appearance-none cursor-pointer accent-accent" />
                </div>
                <div *ngIf="sex === 'femenino'">
                  <label class="flex justify-between text-xs text-text-secondary font-bold uppercase mb-2">
                    <span>Cadera</span>
                    <span class="text-white">{{ hip || 90 }} cm</span>
                  </label>
                  <input type="range" min="40" max="150" [(ngModel)]="hip" (ngModelChange)="calculate()" class="w-full h-2 bg-canvas rounded-lg appearance-none cursor-pointer accent-accent" />
                </div>
              </div>
            </div>

            <!-- Result Card -->
            <div class="bg-surface border border-border-custom rounded-2xl p-5 flex flex-col items-center justify-center relative overflow-hidden">
              <div class="absolute top-0 right-0 p-4 opacity-5">
                 <svg lucideActivity class="w-24 h-24 text-white"></svg>
              </div>
              
              <p class="text-sm text-text-secondary font-bold uppercase tracking-widest mb-1 z-10 m-0">Grasa Corporal</p>
              
              <ng-container *ngIf="isValid">
                <h3 class="text-5xl font-black text-white mb-2 z-10 mt-0">{{ bodyFat }}%</h3>
                <span class="text-sm font-bold uppercase px-3 py-1 rounded-full bg-canvas border border-border-custom z-10 text-white" [ngClass]="categoryColor">
                  {{ categoryName }}
                </span>
              </ng-container>
              <ng-container *ngIf="!isValid">
                <div class="h-20 flex items-center justify-center z-10">
                  <span class="text-text-secondary/50 text-sm font-medium">Ingresa tus medidas</span>
                </div>
              </ng-container>
            </div>

            <button 
              *ngIf="isValid"
              (click)="handleSave()" 
              [disabled]="isSaving"
              class="w-full bg-accent hover:bg-accent/90 active:bg-accent text-on-accent text-sm font-bold px-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50 border-0 cursor-pointer shadow-accent"
            >
              <svg *ngIf="isSaving" lucideRefreshCw class="w-4 h-4 animate-spin"></svg>
              <svg *ngIf="!isSaving" lucideSave class="w-4 h-4"></svg>
              {{ isSaving ? 'Guardando...' : 'Guardar Medición' }}
            </button>
          </ng-container>
        </div>
      </div>
    </div>
  `,
  animations: [
    trigger('expandCollapse', [
      state('void', style({ height: '0px', opacity: 0 })),
      state('*', style({ height: '*', opacity: 1 })),
      transition('void <=> *', animate('300ms ease-in-out'))
    ])
  ]
})
export class BodyFatCalculator implements OnChanges {

  /*
   * Kilos o libras en el resumen de datos. Las circunferencias se quedan en
   * centimetros: la formula de la Marina esta definida sobre centimetros, y
   * convertirlas obligaria a deshacer la conversion antes de calcular.
   */
  unidades = inject(UnitsService);

  @Input() weight: number = 0;
  @Input() height: number = 0;
  @Input() sex: string = '';

  isOpen = false;
  isSaving = false;
  
  neck = 38;
  waist = 80;
  hip = 90;

  bodyFat = 0;
  categoryName = '';
  categoryColor = '';

  get hasAllMetrics() {
    return this.weight > 0 && this.height > 0 && this.sex;
  }

  get isValid() {
    return this.neck > 0 && this.waist > 0 && (this.sex === 'femenino' ? this.hip > 0 : true);
  }

  ngOnChanges() {
    if (this.hasAllMetrics) {
      this.calculate();
    }
  }

  calculate() {
    if (!this.isValid) return;

    // US Navy Method
    let bf = 0;
    if (this.sex === 'masculino') {
      bf = 495 / (1.0324 - 0.19077 * Math.log10(this.waist - this.neck) + 0.15456 * Math.log10(this.height)) - 450;
    } else {
      bf = 495 / (1.29579 - 0.35004 * Math.log10(Number(this.waist) + Number(this.hip) - this.neck) + 0.22100 * Math.log10(this.height)) - 450;
    }
    
    this.bodyFat = Math.max(1, Math.round(bf * 10) / 10);

    // Categories
    if (this.sex === 'masculino') {
      if (this.bodyFat < 6) { this.categoryName = 'Esencial'; this.categoryColor = 'text-muted'; }
      else if (this.bodyFat < 14) { this.categoryName = 'Atleta'; this.categoryColor = 'text-success'; }
      else if (this.bodyFat < 18) { this.categoryName = 'Fitness'; this.categoryColor = 'text-success'; }
      else if (this.bodyFat < 25) { this.categoryName = 'Aceptable'; this.categoryColor = 'text-yellow-400'; }
      else { this.categoryName = 'Obesidad'; this.categoryColor = 'text-danger'; }
    } else {
      if (this.bodyFat < 14) { this.categoryName = 'Esencial'; this.categoryColor = 'text-muted'; }
      else if (this.bodyFat < 21) { this.categoryName = 'Atleta'; this.categoryColor = 'text-success'; }
      else if (this.bodyFat < 25) { this.categoryName = 'Fitness'; this.categoryColor = 'text-success'; }
      else if (this.bodyFat < 32) { this.categoryName = 'Aceptable'; this.categoryColor = 'text-yellow-400'; }
      else { this.categoryName = 'Obesidad'; this.categoryColor = 'text-danger'; }
    }
  }

  handleSave() {
    this.isSaving = true;
    setTimeout(() => {
      this.isSaving = false;
      // Simulated save
    }, 500);
  }
}
