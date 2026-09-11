import { Component, Input, OnChanges , inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UnitsService } from '../../../../core/services/units.service';
import { trigger, transition, style, animate, state } from '@angular/animations';
import { LucideChevronDown, LucideAlertCircle } from '@lucide/angular';

@Component({
  selector: 'app-tdee-calculator',
  standalone: true,
  imports: [CommonModule, LucideChevronDown, LucideAlertCircle],
  template: `
    <div class="bg-surface border border-border-custom rounded-2xl overflow-hidden">
      <button 
        (click)="isOpen = !isOpen"
        class="w-full p-4 flex items-center justify-between hover:bg-white/5 active:bg-white/10 transition-colors bg-transparent border-0 cursor-pointer"
      >
        <span class="text-white font-bold text-lg">Calculadora de Macros (TDEE)</span>
        <svg lucideChevronDown class="w-5 h-5 text-text-secondary transition-transform" [ngClass]="{'rotate-180': isOpen}"></svg>
      </button>

      <div *ngIf="isOpen" @expandCollapse class="overflow-hidden">
        <div class="p-4 border-t border-border-custom">
          <div *ngIf="!hasAllMetrics" class="flex items-start gap-3 bg-danger/10 border border-danger/20 p-4 rounded-xl">
            <svg lucideAlertCircle class="w-5 h-5 text-danger shrink-0 mt-0.5"></svg>
            <p class="text-sm text-danger m-0">
              Por favor completa todos tus datos en <strong>"Mis Datos Corporales"</strong> (peso, altura, edad, sexo, y nivel de actividad) para calcular tus macros correctamente.
            </p>
          </div>
          
          <div *ngIf="hasAllMetrics" class="space-y-4">
            <!--
              Aviso, y va arriba a proposito.
              Estas cifras salen de Mifflin-St Jeor, una formula de poblacion:
              acierta la media y falla en el individuo, a veces por 300 kcal.
              Ensenarlas sin decirlo invita a comer contra un numero inventado.
            -->
            <div class="flex items-start gap-3 rounded-xl border border-dashed border-border-custom
                        bg-canvas/40 p-3">
              <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full
                           bg-steel/15 text-2xs font-black text-steel" aria-hidden="true">i</span>
              <p class="m-0 text-sm leading-relaxed text-muted">
                <strong class="text-text-primary">Esto es una estimación, no una prescripción.</strong>
                Sale de una fórmula de población: acierta de media y puede fallarte por
                cientos de calorías. Úsalo como punto de partida y ajústalo con lo que
                marque la báscula en dos o tres semanas.
              </p>
            </div>

            <div class="bg-canvas border border-border-custom rounded-xl p-3 flex flex-wrap gap-x-4 gap-y-2 items-center justify-center mb-2">
               <span class="text-sm font-medium text-white">{{ unidades.peso(weight) }} {{ unidades.unidadPeso() }}</span>
               <span class="text-sm font-medium text-white">{{ unidades.altura(height) }} {{ unidades.unidadAltura() }}</span>
               <span class="text-sm font-medium text-white">{{ age }} años</span>
               <span class="text-sm font-medium text-white capitalize">{{ sex }}</span>
            </div>

            <!-- Mantenimiento -->
            <div class="p-4 rounded-2xl border bg-surface border-border-custom">
              <div class="flex justify-between items-center mb-4">
                <h4 class="font-bold text-white text-sm m-0">Mantenimiento</h4>
                <span class="text-xl font-black text-white">{{ tdeeMaintenance }} kcal</span>
              </div>
              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Proteína</p>
                  <p class="font-black text-white m-0">{{ macrosMaintenance.protein }}g</p>
                </div>
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Carbos</p>
                  <p class="font-black text-white m-0">{{ macrosMaintenance.carbs }}g</p>
                </div>
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Grasas</p>
                  <p class="font-black text-white m-0">{{ macrosMaintenance.fat }}g</p>
                </div>
              </div>
            </div>

            <!-- Pérdida de grasa -->
            <div class="p-4 rounded-2xl border bg-danger/10 border-danger/20">
              <div class="flex justify-between items-center mb-4">
                <h4 class="font-bold text-white text-sm m-0">Pérdida de Grasa (Déficit)</h4>
                <span class="text-xl font-black text-danger">{{ tdeeCut }} kcal</span>
              </div>
              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Proteína</p>
                  <p class="font-black text-white m-0">{{ macrosCut.protein }}g</p>
                </div>
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Carbos</p>
                  <p class="font-black text-white m-0">{{ macrosCut.carbs }}g</p>
                </div>
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Grasas</p>
                  <p class="font-black text-white m-0">{{ macrosCut.fat }}g</p>
                </div>
              </div>
            </div>

            <!-- Hipertrofia -->
            <div class="p-4 rounded-2xl border bg-success/10 border-success/20">
              <div class="flex justify-between items-center mb-4">
                <h4 class="font-bold text-white text-sm m-0">Hipertrofia (Superávit)</h4>
                <span class="text-xl font-black text-success">{{ tdeeBulk }} kcal</span>
              </div>
              <div class="grid grid-cols-3 gap-2 text-center">
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Proteína</p>
                  <p class="font-black text-white m-0">{{ macrosBulk.protein }}g</p>
                </div>
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Carbos</p>
                  <p class="font-black text-white m-0">{{ macrosBulk.carbs }}g</p>
                </div>
                <div class="bg-canvas/50 p-2 rounded-xl">
                  <p class="text-2xs text-text-secondary font-bold uppercase m-0">Grasas</p>
                  <p class="font-black text-white m-0">{{ macrosBulk.fat }}g</p>
                </div>
              </div>
            </div>

          </div>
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
export class TDEECalculator implements OnChanges {

  /** Kilos o libras: los datos de entrada tambien se ensenan en su unidad. */
  unidades = inject(UnitsService);

  @Input() weight: number = 0;
  @Input() height: number = 0;
  @Input() age: number = 0;
  @Input() sex: string = '';
  @Input() activity: string = '';

  isOpen = false;
  
  tdeeMaintenance = 0;
  tdeeCut = 0;
  tdeeBulk = 0;
  
  macrosMaintenance = { protein: 0, carbs: 0, fat: 0 };
  macrosCut = { protein: 0, carbs: 0, fat: 0 };
  macrosBulk = { protein: 0, carbs: 0, fat: 0 };

  get hasAllMetrics() {
    return this.weight > 0 && this.height > 0 && this.age > 0 && this.sex && this.activity;
  }

  ngOnChanges() {
    if (this.hasAllMetrics) {
      this.calculate();
    }
  }

  calculate() {
    // Basic BMR Harris-Benedict
    let bmr = 0;
    if (this.sex === 'masculino') {
      bmr = 88.362 + (13.397 * this.weight) + (4.799 * this.height) - (5.677 * this.age);
    } else {
      bmr = 447.593 + (9.247 * this.weight) + (3.098 * this.height) - (4.330 * this.age);
    }

    let multiplier = 1.2;
    if (this.activity === 'ligero') multiplier = 1.375;
    if (this.activity === 'moderado') multiplier = 1.55;
    if (this.activity === 'activo') multiplier = 1.725;
    if (this.activity === 'muy_activo') multiplier = 1.9;

    this.tdeeMaintenance = Math.round(bmr * multiplier);
    this.tdeeCut = this.tdeeMaintenance - 500;
    this.tdeeBulk = this.tdeeMaintenance + 300;

    // Macro simplified distribution (2.2g prot per kg, 1g fat per kg, rest carbs)
    const protG = Math.round(this.weight * 2.2);
    const fatG = Math.round(this.weight * 1);
    const protCals = protG * 4;
    const fatCals = fatG * 9;

    this.macrosMaintenance = {
      protein: protG,
      fat: fatG,
      carbs: Math.max(0, Math.round((this.tdeeMaintenance - protCals - fatCals) / 4))
    };

    this.macrosCut = {
      protein: protG,
      fat: fatG,
      carbs: Math.max(0, Math.round((this.tdeeCut - protCals - fatCals) / 4))
    };

    this.macrosBulk = {
      protein: protG,
      fat: fatG,
      carbs: Math.max(0, Math.round((this.tdeeBulk - protCals - fatCals) / 4))
    };
  }
}
