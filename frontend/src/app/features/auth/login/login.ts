import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { LucideChevronLeft, LucideEye, LucideEyeOff } from '@lucide/angular';
import { AuthService } from '../../../core/services/auth.service';
import { mensajeDeError } from '../../../core/interceptors/auth.interceptor';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LucideChevronLeft, LucideEye, LucideEyeOff],
  templateUrl: './login.html'
})
export class Login {
  email = '';
  password = '';
  loading = false;
  showPassword = false;
  /** Mensaje del backend. Antes el error solo iba a la consola. */
  error = '';

  // Icons
  ChevronLeft = LucideChevronLeft;
  Eye = LucideEye;
  EyeOff = LucideEyeOff;

  constructor(
    private router: Router,
    private ruta: ActivatedRoute,
    private authService: AuthService
  ) {}

  handleSubmit() {
    if (this.loading) return;

    this.error = '';

    if (!this.email.trim() || !this.password) {
      this.error = 'Escribe tu correo y tu contraseña.';
      return;
    }

    this.loading = true;
    this.authService.login({ email: this.email.trim(), password: this.password }).subscribe({
      next: () => {
        this.loading = false;
        // Si el guard nos trajo aquí desde otra pantalla, se vuelve a ella.
        const destino = this.ruta.snapshot.queryParamMap.get('redirigir') || '/dashboard';
        this.router.navigateByUrl(destino);
      },
      error: (err) => {
        this.loading = false;
        this.error = mensajeDeError(err, 'No hemos podido iniciar sesión.');
      }
    });
  }
}
