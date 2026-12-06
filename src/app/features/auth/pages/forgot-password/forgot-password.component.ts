import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnDestroy, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  LucideAngularModule,
  Mail,
} from 'lucide-angular';
import { AuthService } from '../../services/auth.service';
import { PasswordResetStateService } from '../../services/password-reset-state.service';
import { LoadingModalComponent } from '../../../../shared/components/loading-modal/loading-modal.component';
import { ModalState } from '../../../../core/models/ModalState';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    LoadingModalComponent,
  ],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent implements OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private passwordResetState = inject(PasswordResetStateService);

  readonly icons = { Mail, KeyRound, ArrowRight, ArrowLeft, AlertCircle };

  isSubmitting = signal(false);
  errorMessage = signal<string | null>(null);
  modalState = signal<ModalState>({ status: 'oculto', title: '', subtitle: '' });
  private modalTimeoutId: ReturnType<typeof setTimeout> | null = null;

  forgotForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnDestroy(): void {
    if (this.modalTimeoutId) {
      clearTimeout(this.modalTimeoutId);
      this.modalTimeoutId = null;
    }
  }

  onSubmit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.errorMessage.set(null);

    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    const normalizedEmail = (this.forgotForm.get('email')?.value ?? '').trim().toLowerCase();

    this.isSubmitting.set(true);
    this.modalState.set({
      status: 'cargando',
      title: 'Enviando código...',
      subtitle: 'Procesando tu solicitud de recuperación de contraseña.',
    });

    this.authService
      .requestPasswordReset({ email: normalizedEmail })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (response) => {
          this.passwordResetState.setEmail(normalizedEmail);

          const successMsg =
            response.message ||
            'Si el correo está registrado, recibirás un código de verificación en los próximos minutos.';

          this.modalState.set({
            status: 'exito',
            title: 'Solicitud enviada',
            subtitle: successMsg,
          });

          if (this.modalTimeoutId) {
            clearTimeout(this.modalTimeoutId);
          }
          this.modalTimeoutId = setTimeout(() => {
            this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
            this.modalTimeoutId = null;
            this.router.navigate(['/auth/verify-email'], {
              queryParams: { mode: 'password-reset', email: normalizedEmail },
            });
          }, 1500);
        },
        error: (err: HttpErrorResponse) => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
          if (err.status === 0) {
            this.errorMessage.set(
              'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.'
            );
            return;
          }
          const msg =
            err.error?.error ||
            err.error?.detail ||
            err.error?.message ||
            'No se pudo procesar tu solicitud en este momento. Inténtalo nuevamente.';
          this.errorMessage.set(msg);
        },
      });
  }
}
