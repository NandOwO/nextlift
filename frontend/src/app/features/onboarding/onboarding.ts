import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { trigger, transition, style, animate, state } from '@angular/animations';
import { Router, RouterLink } from '@angular/router';
import { LucideDumbbell } from '@lucide/angular';

import { OnboardingService } from '../../core/services/onboarding.service';
import { TourService } from '../../core/services/tour.service';
import { UnitsService } from '../../core/services/units.service';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideDumbbell],
  templateUrl: './onboarding.html',
  animations: [
    trigger('slideAnimation', [
      transition(':enter', [
        style({ transform: 'translateX({{enterX}}px)', opacity: 0 }),
        animate('0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)', style({ transform: 'translateX(0)', opacity: 1 }))
      ], { params: { enterX: 50 } }),
      transition(':leave', [
        animate('0.3s ease-in', style({ transform: 'translateX({{leaveX}}px)', opacity: 0 }))
      ], { params: { leaveX: -50 } })
    ])
  ]
})
export class Onboarding implements OnInit {

  private guia = inject(TourService);
  unidades = inject(UnitsService);

  /**
   * Rangos validos, en la unidad que se este usando.
   *
   * Los limites tienen que moverse con el sistema: 300 kg es un tope razonable,
   * pero en libras el tope son 660. Con el rango fijo en metrico, alguien que
   * eligiera libras no podria escribir su peso.
   */
  get limites() {
    return this.unidades.esImperial()
      ? { pesoMin: 66,  pesoMax: 660, altMin: 39, altMax: 98 }
      : { pesoMin: 30,  pesoMax: 300, altMin: 100, altMax: 250 };
  }

  /** Cambia el sistema y reescribe los limites del formulario. */
  cambiarSistema(sistema: 'metrico' | 'imperial') {
    if (this.unidades.sistema() === sistema) return;
    this.unidades.cambiar(sistema);
    this.aplicarLimitesSiExiste();

    // Lo ya escrito se borra: un "75" que era kilos no significa lo mismo en
    // libras, y convertirlo a la callada dejaria a la persona mirando un numero
    // que no ha escrito.
    this.onboardingForm.patchValue({ weight_kg: null, height_cm: null });
  }

  private aplicarLimitesSiExiste() {
    if (!this.onboardingForm) return;
    this.aplicarLimites();
  }

  private aplicarLimites() {
    const l = this.limites;
    const peso = this.onboardingForm.get('weight_kg');
    const alt = this.onboardingForm.get('height_cm');
    peso?.setValidators([Validators.required, Validators.min(l.pesoMin), Validators.max(l.pesoMax)]);
    alt?.setValidators([Validators.required, Validators.min(l.altMin), Validators.max(l.altMax)]);
    peso?.updateValueAndValidity();
    alt?.updateValueAndValidity();
  }
  step = 1;
  totalSteps = 7;
  direction = 1; // 1 for forward, -1 for backward
  isSubmitting = false;
  isSuccess = false;
  
  onboardingForm!: FormGroup;

  readonly ROUTINE_TYPE_RECOMMENDATION = 'recommendation';

  constructor(private fb: FormBuilder, private router: Router, private onboardingService: OnboardingService) {}

  ngOnInit() {
    this.onboardingForm = this.fb.group({
      weight_kg: [null, [Validators.required, Validators.min(30), Validators.max(300)]],
      height_cm: [null, [Validators.required, Validators.min(100), Validators.max(250)]],
      unit_preference: [this.unidades.aClave()],
      age: [null, [Validators.required, Validators.min(14), Validators.max(100)]],
      sex: ['masculino', Validators.required],
      activity_level: ['sedentario', Validators.required],
      training_goal: ['hipertrofia', Validators.required],
      training_experience: ['principiante', Validators.required],
      routine_type: ['recommendation', Validators.required],
      days_per_week: [3, [Validators.required, Validators.min(1), Validators.max(7)]]
    });

    // Enforce health constraints robustly
    this.onboardingForm.valueChanges.subscribe(values => {
      const exp = values.training_experience;
      const act = values.activity_level;
      const isBeginnerOrSedentary = exp === 'principiante' || act === 'sedentario';
      
      if (isBeginnerOrSedentary) {
        if (values.routine_type === 'arnold_split' || values.routine_type === 'ppl') {
          this.onboardingForm.get('routine_type')?.setValue('recommendation', { emitEvent: false });
        }
        if (values.days_per_week > 4) {
          this.onboardingForm.get('days_per_week')?.setValue(4, { emitEvent: false });
        }
      }
    });
  }

  get formControls() {
    return this.onboardingForm.controls;
  }

  get animationParams() {
    return { 
      value: this.step, 
      params: { 
        enterX: this.direction > 0 ? 50 : -50, 
        leaveX: this.direction > 0 ? -50 : 50 
      } 
    };
  }

  setFieldValue(field: string, value: any) {
    this.onboardingForm.get(field)?.setValue(value);
  }

  isFieldSelected(field: string, value: string) {
    return this.onboardingForm.get(field)?.value === value;
  }

  async paginate(newDirection: number) {
    if (newDirection > 0) {
      let fieldsToValidate: string[] = [];
      if (this.step === 1) fieldsToValidate = ['weight_kg', 'height_cm', 'age', 'sex'];
      if (this.step === 2) fieldsToValidate = ['activity_level'];
      if (this.step === 3) fieldsToValidate = ['training_goal'];
      if (this.step === 4) fieldsToValidate = ['training_experience'];
      if (this.step === 5) fieldsToValidate = ['routine_type'];
      if (this.step === 6) fieldsToValidate = ['days_per_week'];

      let isValid = true;
      for (const field of fieldsToValidate) {
        const control = this.onboardingForm.get(field);
        control?.markAsTouched();
        if (control?.invalid) {
          isValid = false;
        }
      }

      if (!isValid) return;
    }

    this.direction = newDirection;
    
    // Apply logical constraints when moving forward to specific steps
    if (newDirection > 0) {
      if (this.step === 4) { // Moving to Step 5: Routine Type
        const exp = this.onboardingForm.get('training_experience')?.value;
        const activity = this.onboardingForm.get('activity_level')?.value;
        const currentRoutine = this.onboardingForm.get('routine_type')?.value;

        if ((exp === 'principiante' || activity === 'sedentario') && 
            (currentRoutine === 'arnold_split' || currentRoutine === 'ppl')) {
            this.onboardingForm.patchValue({ routine_type: 'recommendation' });
        }
      }
      
      if (this.step === 5) { // Moving to Step 6: Days per week
        const days = this.onboardingForm.get('days_per_week')?.value;
        const maxDays = this.getMaxDays();
        if (days > maxDays) {
            this.onboardingForm.patchValue({ days_per_week: maxDays });
        }
      }
    }

    // Timeout para permitir que la animación saliente comience
    setTimeout(() => {
      this.step += newDirection;
    }, 0);
  }

  getMaxDays(): number {
    const exp = this.onboardingForm.get('training_experience')?.value;
    const activity = this.onboardingForm.get('activity_level')?.value;
    if (exp === 'principiante' || activity === 'sedentario') {
        return 4;
    }
    return 7;
  }

  async onSubmit() {
    if (this.onboardingForm.invalid) return;

    this.isSubmitting = true;
    
    // Apply logical validations before sending (fallback to recommended if invalid combo)
    const exp = this.onboardingForm.get('training_experience')?.value;
    const activity = this.onboardingForm.get('activity_level')?.value;
    const routineType = this.onboardingForm.get('routine_type')?.value;
    const days = this.onboardingForm.get('days_per_week')?.value;

    if (exp === 'principiante' || activity === 'sedentario') {
        if (routineType === 'arnold_split' || routineType === 'push_pull_legs' || days > 4) {
            this.onboardingForm.patchValue({ routine_type: 'recommendation', days_per_week: Math.min(days, 4) });
        }
    }

    /*
     * A la API va SIEMPRE metrico. El formulario tiene los numeros en la unidad
     * elegida, asi que se convierten aqui, en el ultimo sitio antes de salir.
     * Guardar libras en una columna que se llama weight_kg seria una bomba de
     * relojeria: nadie que lea esa tabla despues lo sabria.
     */
    const datos = {
      ...this.onboardingForm.value,
      weight_kg: this.unidades.pesoAMetrico(this.onboardingForm.value.weight_kg),
      height_cm: this.unidades.alturaAMetrico(this.onboardingForm.value.height_cm),
      unit_preference: this.unidades.aClave()
    };

    this.onboardingService.completeOnboarding(datos).subscribe({
      next: () => {
        this.isSuccess = true;
        setTimeout(() => {
          this.router.navigate(['/dashboard']).then(() => {
            // La guía arranca justo aquí y solo la primera vez: es el único
            // momento en que la persona acaba de decidir usar la app y todavía
            // no ha visto ninguna pantalla. Se espera a que el panel esté
            // montado, porque la guía señala elementos reales.
            if (this.guia.pendiente()) {
              setTimeout(() => this.guia.empezar(), 600);
            }
          });
        }, 1500);
      },
      error: (err) => {
        console.error('Failed to complete onboarding', err);
        this.isSubmitting = false;
      }
    });
  }

  formatLabel(val: string): string {
    if (val === this.ROUTINE_TYPE_RECOMMENDATION) return 'Recomendada';
    return val.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
}
