import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { LucideChevronLeft, LucideEye, LucideEyeOff } from '@lucide/angular';
import { AuthService } from '../../../core/services/auth.service';
import { mensajeDeError } from '../../../core/interceptors/auth.interceptor';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LucideChevronLeft, LucideEye, LucideEyeOff],
  templateUrl: './register.html'
})
export class Register {
  fullName = '';
  email = '';
  password = '';
  loading = false;
  showPassword = false;
  error = '';

  // Icons
  ChevronLeft = LucideChevronLeft;
  Eye = LucideEye;
  EyeOff = LucideEyeOff;

  constructor(private router: Router, private authService: AuthService) {}

  handleSubmit() {
    if (this.loading) return;

    this.error = '';

    // Validación mínima en cliente para no gastar un viaje al servidor.
    // La de verdad la hace el backend y su mensaje es el que se muestra.
    if (!this.fullName.trim()) {
      this.error = 'Escribe tu nombre.';
      return;
    }
    if (!this.email.trim()) {
      this.error = 'Escribe tu correo electrónico.';
      return;
    }
    if (this.password.length < 6) {
      this.error = 'La contraseña necesita al menos 6 caracteres.';
      return;
    }

    this.loading = true;
    this.authService.register({
      email: this.email.trim(),
      password: this.password,
      name: this.fullName.trim()
    }).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/gracias']);
      },
      error: (err) => {
        this.loading = false;
        this.error = mensajeDeError(err, 'No hemos podido crear la cuenta.');
      }
    });
  }
}
