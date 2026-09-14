import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MuscleVolume } from '../../../../shared/models/analysis.model';

interface Segmento {
  clave: 'empuje' | 'tiron' | 'pierna';
  nombre: string;
  kg: number;
  pct: number;
  color: string;
}

/**
 * Reparto del volumen entre empuje, tirón y pierna.
 *
 * El mapa muscular dice qué grupo está frío; esto dice otra cosa: si el
 * conjunto está descompensado. Es el desequilibrio más común en quien
 * entrena por su cuenta —mucho press, poco remo— y no se ve mirando músculo
 * a músculo, porque el pecho y la espalda pueden tener ambos "algo".
 *
 * Abdomen y cuello quedan fuera del reparto: no son ni empuje ni tirón, y
 * meterlos en cualquiera de los dos lados falsearía la lectura.
 */
@Component({
  selector: 'app-muscle-balance',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section *ngIf="total > 0" class="card">
      <div class="flex items-start justify-between gap-3">
        <div>
          <span class="font-display text-lg tracking-wide text-text-primary">Balance</span>
          <p class="m-0 text-2xs text-faint">Últimos {{ dias }} días · empuje, tirón y pierna</p>
        </div>
      </div>

      <!-- Una barra, tres tramos. El ancho es el porcentaje: se lee sin números. -->
      <div class="mt-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full" role="img"
           [attr.aria-label]="descripcion()">
        <span *ngFor="let s of segmentos; let i = index"
              class="tramo block h-full"
              [style.width.%]="s.pct"
              [style.background]="s.color"
              [style.animation-delay]="(i * 90) + 'ms'"></span>
      </div>

      <div class="mt-3 grid grid-cols-3 gap-2">
        <div *ngFor="let s of segmentos">
          <p class="m-0 flex items-center gap-1.5 text-2xs text-faint">
            <span class="h-1.5 w-1.5 rounded-full" [style.background]="s.color" aria-hidden="true"></span>
            {{ s.nombre }}
          </p>
          <p class="m-0 font-display text-xl tracking-wide text-text-primary">
            {{ s.pct }}<span class="font-body text-sm font-medium text-subtle"> %</span>
          </p>
        </div>
      </div>

      <p *ngIf="aviso" class="m-0 mt-3 border-t border-border-custom pt-3 text-sm text-muted">
        {{ aviso }}
      </p>
    </section>
  `,
  styles: [`
    .tramo {
      transform-origin: left;
      animation: crecer 600ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
    }
    @keyframes crecer { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @media (prefers-reduced-motion: reduce) { .tramo { animation: none; } }
  `]
})
export class MuscleBalance {

  @Input() dias = 28;

  private static readonly GRUPOS: Record<string, Segmento['clave']> = {
    pecho: 'empuje', hombros: 'empuje', triceps: 'empuje',
    espalda: 'tiron', trapecio: 'tiron', biceps: 'tiron', antebrazos: 'tiron',
    cuadriceps: 'pierna', isquios: 'pierna', gluteos: 'pierna', gemelos: 'pierna',
    aductores: 'pierna', abductores: 'pierna'
  };

  segmentos: Segmento[] = [];
  total = 0;
  aviso = '';

  @Input() set volumen(v: MuscleVolume[] | null) {
    const kg: Record<Segmento['clave'], number> = { empuje: 0, tiron: 0, pierna: 0 };
    for (const m of v ?? []) {
      const g = MuscleBalance.GRUPOS[m.muscle];
      if (g) kg[g] += m.volumeKg;
    }
    this.total = kg.empuje + kg.tiron + kg.pierna;

    const pct = (n: number) => this.total > 0 ? Math.round((n / this.total) * 100) : 0;
    this.segmentos = [
      { clave: 'empuje', nombre: 'Empuje', kg: kg.empuje, pct: pct(kg.empuje), color: 'rgb(var(--accent))' },
      { clave: 'tiron',  nombre: 'Tirón',  kg: kg.tiron,  pct: pct(kg.tiron),  color: 'rgb(var(--steel))' },
      { clave: 'pierna', nombre: 'Pierna', kg: kg.pierna, pct: pct(kg.pierna), color: 'rgb(var(--text-primary) / 0.35)' }
    ];
    this.aviso = this.leer(kg);
  }

  /**
   * Solo habla cuando hay algo que decir. Los umbrales son los que se usan
   * en la práctica: empuje/tirón por encima de 1.5 es hombro adelantado
   * en unos meses, y una pierna por debajo del 20 % es la mitad del cuerpo
   * sin entrenar.
   */
  private leer(kg: Record<Segmento['clave'], number>): string {
    if (this.total <= 0) return '';
    if (kg.tiron > 0 && kg.empuje / kg.tiron >= 1.5) {
      return 'Empujas bastante más de lo que tiras. Un remo o unas dominadas más por semana equilibran el hombro.';
    }
    if (kg.empuje > 0 && kg.tiron / kg.empuje >= 1.5) {
      return 'Tiras bastante más de lo que empujas. Un press más por semana lo compensa.';
    }
    if (kg.pierna / this.total < 0.2 && this.total > 500) {
      return 'La pierna se lleva menos de una quinta parte. Es la mitad del cuerpo.';
    }
    return '';
  }

  descripcion(): string {
    return this.segmentos.map(s => `${s.nombre} ${s.pct} %`).join(', ');
  }
}
