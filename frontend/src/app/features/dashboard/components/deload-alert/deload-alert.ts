import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAlertCircle, LucideX } from '@lucide/angular';
import { trigger, transition, style, animate } from '@angular/animations';

export interface PlateauAlert {
  type: string;
  exercise: string;
  message: string;
}

@Component({
  selector: 'app-deload-alert',
  standalone: true,
  imports: [CommonModule, LucideAlertCircle, LucideX],
  template: `
    <div *ngIf="isVisible && alert" @fadeIn class="bg-accent/10 border border-accent/20 rounded-3xl p-6 relative flex gap-4 items-start">
      <button 
        (click)="handleDismiss()"
        class="absolute top-4 right-4 text-accent/50 hover:text-accent transition-colors p-1 bg-transparent border-0 cursor-pointer"
        aria-label="Entendido"
      >
        <svg lucideX class="w-5 h-5"></svg>
      </button>
      
      <div class="bg-accent/20 p-2 rounded-xl shrink-0 text-accent">
        <svg lucideAlertCircle class="w-5 h-5"></svg>
      </div>
      <div class="pr-6">
        <h4 class="text-caption uppercase tracking-wider mb-2 text-accent mt-0">Aviso de Estancamiento</h4>
        <p class="text-body text-ink leading-relaxed mt-0">
          {{ alert.message }}
        </p>
        <button
          (click)="handleDismiss()"
          class="mt-3 px-4 py-2 bg-accent/20 hover:bg-accent/30 text-accent font-bold rounded-xl text-sm transition-colors border-0 cursor-pointer"
        >
          Entendido
        </button>
      </div>
    </div>
  `,
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('0.4s ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
export class DeloadAlertComponent implements OnInit {
  @Input() alert!: PlateauAlert | null;
  isVisible = false;

  ngOnInit() {
    if (!this.alert) return;

    const dismissKey = `deload_dismissed_${this.alert.exercise}`;
    const dismissedAtStr = localStorage.getItem(dismissKey);

    if (dismissedAtStr) {
      const dismissedAt = new Date(dismissedAtStr);
      const daysSinceDismiss = (new Date().getTime() - dismissedAt.getTime()) / (1000 * 3600 * 24);

      if (daysSinceDismiss < 7) {
        return;
      }
    }

    this.isVisible = true;
  }

  handleDismiss() {
    if (!this.alert) return;
    const dismissKey = `deload_dismissed_${this.alert.exercise}`;
    localStorage.setItem(dismissKey, new Date().toISOString());
    this.isVisible = false;
  }
}
