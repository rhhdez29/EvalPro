import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize, startWith } from 'rxjs';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Key,
  Lock,
  LucideAngularModule,
  Save,
} from 'lucide-angular';
import { AuthService } from '../../services/auth.service';
import { PasswordResetStateService } from '../../services/password-reset-state.service';
import { FormUtilsService } from '../../../../shared/utils/form-utils.service';
import { LoadingModalComponent } from '../../../../shared/components/loading-modal/loading-modal.component';
import { PasswordStrengthMeterComponent } from '../../../../shared/components/password-strength-meter/password-strength-meter.component';
import { PasswordUserInputs } from '../../../../shared/utils/password-strength.utils';
import { ModalState } from '../../../../core/models/ModalState';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    LoadingModalComponent,
    PasswordStrengthMeterComponent,
  ],
  templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private passwordResetState = inject(PasswordResetStateService);
  public formUtils = inject(FormUtilsService);

  readonly icons = { Lock, Key, Eye, EyeOff, Save, AlertCircle, ArrowLeft };

  readonly stateEmail = this.passwordResetState.email;
  readonly stateResetToken = this.passwordResetState.resetToken;

  showNewPassword = signal(false);
  showConfirmPassword = signal(false);
  isSubmitting = signal(false);
  serverErrors = signal<string[]>([]);
  isTokenError = signal(false);
  modalState = signal<ModalState>({ status: 'oculto', title: '', subtitle: '' });
  private modalTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPass = control.get('new_password')?.value;
    const confirmPass = control.get('confirm_password')?.value;
    if (!newPass || !confirmPass) return null;
    return newPass === confirmPass ? null : { passwordMismatch: true };
  }

  resetForm: FormGroup = this.fb.group(
    {
      new_password: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          this.formUtils.notNumericOnlyPasswordValidator(),
        ],
      ],
      confirm_password: ['', [Validators.required, Validators.minLength(8)]],
    },
    {
      validators: [this.passwordsMatchValidator],
    }
  );

  private formValues = toSignal(
    this.resetForm.valueChanges.pipe(startWith(this.resetForm.getRawValue())),
    { initialValue: this.resetForm.getRawValue() }
  );

  passwordValue = computed(() => this.formValues().new_password ?? '');
  passwordUserInputs = computed<PasswordUserInputs>(() => ({
    email: this.stateEmail(),
  }));

  get isConfirmPasswordMismatch(): boolean {
    const confirmCtrl = this.resetForm.get('confirm_password');
    return !!(
      this.resetForm.hasError('passwordMismatch') &&
      confirmCtrl?.touched &&
      confirmCtrl?.value
    );
  }

  ngOnInit(): void {
    if (!this.passwordResetState.hasValidResetSession()) {
      this.router.navigate(['/auth/forgot-password'], { replaceUrl: true });
    }
  }

  ngOnDestroy(): void {
    if (this.modalTimeoutId) {
      clearTimeout(this.modalTimeoutId);
      this.modalTimeoutId = null;
    }
  }

  toggleNewPassword(): void {
    this.showNewPassword.update((v) => !v);
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword.update((v) => !v);
  }

  onSubmit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.serverErrors.set([]);
    this.isTokenError.set(false);

    if (!this.passwordResetState.hasValidResetSession()) {
      this.router.navigate(['/auth/forgot-password'], { replaceUrl: true });
      return;
    }

    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    const { new_password, confirm_password } = this.resetForm.getRawValue();

    this.isSubmitting.set(true);
    this.modalState.set({
      status: 'cargando',
      title: 'Restableciendo contraseña...',
      subtitle: 'Por favor espera un momento.',
    });

    this.authService
      .confirmPasswordReset({
        email: this.stateEmail(),
        reset_token: this.stateResetToken(),
        new_password,
        confirm_password,
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (response) => {
          this.passwordResetState.clear();
          this.resetForm.reset();
          this.showNewPassword.set(false);
          this.showConfirmPassword.set(false);

          this.modalState.set({
            status: 'exito',
            title: '¡Contraseña restablecida!',
            subtitle:
              response.message ||
              'Tu contraseña se actualizó correctamente. Redirigiendo al inicio de sesión...',
          });

          if (this.modalTimeoutId) {
            clearTimeout(this.modalTimeoutId);
          }
          this.modalTimeoutId = setTimeout(() => {
            this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
            this.modalTimeoutId = null;
            this.router.navigate(['/auth/login'], {
              queryParams: { reset: 'success' },
              replaceUrl: true,
            });
          }, 1500);
        },
        error: (err: HttpErrorResponse) => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
          const { messages, tokenInvalid } = this.extractResetErrors(err);
          this.serverErrors.set(messages);
          this.isTokenError.set(tokenInvalid);
        },
      });
  }

  private extractResetErrors(err: HttpErrorResponse): {
    messages: string[];
    tokenInvalid: boolean;
  } {
    if (err.status === 0) {
      return {
        messages: [
          'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.',
        ],
        tokenInvalid: false,
      };
    }

    const body = err.error;
    const messages: string[] = [];
    let tokenInvalid = false;

    const pushMessage = (value: unknown) => {
      if (typeof value === 'string' && value.trim()) {
        const clean = value.trim();
        if (!messages.includes(clean)) {
          messages.push(clean);
        }
      } else if (Array.isArray(value)) {
        for (const item of value) {
          pushMessage(item);
        }
      }
    };

    if (body && typeof body === 'object') {
      if (body.errors && typeof body.errors === 'object') {
        if (body.errors.reset_token) {
          tokenInvalid = true;
        }
        for (const fieldErrors of Object.values(body.errors)) {
          pushMessage(fieldErrors);
        }
      }

      if (messages.length === 0) {
        const knownFields = ['new_password', 'confirm_password', 'reset_token', 'non_field_errors'];
        for (const field of knownFields) {
          if (field in body) {
            if (field === 'reset_token') {
              tokenInvalid = true;
            }
            pushMessage(body[field]);
          }
        }
      }

      if (messages.length === 0) {
        pushMessage(body.error);
        pushMessage(body.detail);
        pushMessage(body.message);
      }
    }

    if (
      !tokenInvalid &&
      messages.some((m) => /token|expirad|inv[aá]lid|sesi[oó]n/i.test(m))
    ) {
      tokenInvalid = true;
    }

    if (messages.length === 0) {
      return {
        messages: ['Ocurrió un error al restablecer tu contraseña. Inténtalo nuevamente.'],
        tokenInvalid: false,
      };
    }

    return { messages, tokenInvalid };
  }
}
