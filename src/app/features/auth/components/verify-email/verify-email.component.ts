import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { LucideAngularModule, Mail, KeyRound, ArrowRight, CheckCircle, CircleX, RefreshCw } from 'lucide-angular';
import { AuthService } from '../../services/auth.service';
import { PasswordResetStateService } from '../../services/password-reset-state.service';
import { LoadingModalComponent } from '../../../../shared/components/loading-modal/loading-modal.component';
import { OnlyNumbersDirective } from '../../../../shared/directives/only-numbers.directive';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    LoadingModalComponent,
    OnlyNumbersDirective
  ],
  templateUrl: './verify-email.component.html'
})
export class VerifyEmailComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private passwordResetState = inject(PasswordResetStateService);

  readonly icons = { Mail, KeyRound, ArrowRight, CheckCircle, CircleX, RefreshCw };

  mode = signal<'register' | 'password-reset'>('register');
  isPasswordResetMode = computed(() => this.mode() === 'password-reset');

  pageTitle = computed(() =>
    this.isPasswordResetMode() ? 'Recupera tu Contraseña' : 'Verifica tu Correo'
  );
  pageSubtitle = computed(() =>
    this.isPasswordResetMode()
      ? 'Ingresa el código de 6 dígitos enviado a tu correo electrónico para continuar con el restablecimiento de tu contraseña.'
      : 'Ingresa el código de 6 dígitos enviado a tu correo institucional para activar tu cuenta en EvalPro.'
  );
  submitButtonLabel = computed(() =>
    this.isPasswordResetMode() ? 'Verificar Código' : 'Activar Cuenta'
  );
  loginPrompt = computed(() =>
    this.isPasswordResetMode() ? '¿Recordaste tu contraseña?' : '¿Ya activaste tu cuenta?'
  );
  changeEmailPrompt = computed(() =>
    this.isPasswordResetMode()
      ? '¿Te equivocaste de correo?'
      : '¿Te equivocaste de correo al registrarte?'
  );
  changeEmailLinkLabel = computed(() =>
    this.isPasswordResetMode() ? 'Cambiar correo' : 'Volver a registrarse'
  );
  changeEmailLinkRoute = computed(() =>
    this.isPasswordResetMode() ? '/auth/forgot-password' : '/auth/register'
  );

  errorMessage = signal<string | null>(null);
  resendSuccessMessage = signal<string | null>(null);
  isResending = signal<boolean>(false);
  resendCooldown = signal<number>(0);
  private cooldownInterval: ReturnType<typeof setInterval> | null = null;
  private modalTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private querySub: Subscription | null = null;

  modalState = signal<{
    status: 'oculto' | 'cargando' | 'exito' | 'error';
    title: string;
    subtitle: string;
  }>({
    status: 'oculto',
    title: '',
    subtitle: ''
  });

  formVerify: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    otp_code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
  });

  ngOnInit(): void {
    this.querySub = this.route.queryParamMap.subscribe(params => {
      const modeParam = params.get('mode');
      const resolvedMode: 'register' | 'password-reset' =
        modeParam === 'password-reset' ? 'password-reset' : 'register';
      this.mode.set(resolvedMode);

      const emailParam = params.get('email');
      if (emailParam) {
        this.formVerify.patchValue({ email: emailParam });
      } else if (resolvedMode === 'password-reset' && this.passwordResetState.email()) {
        this.formVerify.patchValue({ email: this.passwordResetState.email() });
      }
    });
  }

  ngOnDestroy(): void {
    if (this.cooldownInterval) {
      clearInterval(this.cooldownInterval);
    }
    if (this.modalTimeoutId) {
      clearTimeout(this.modalTimeoutId);
    }
    this.querySub?.unsubscribe();
  }

  verifyCode(): void {
    this.errorMessage.set(null);
    this.resendSuccessMessage.set(null);

    if (this.formVerify.invalid) {
      this.formVerify.markAllAsTouched();
      return;
    }

    const { email, otp_code } = this.formVerify.getRawValue();
    const trimmedEmail = email.trim();
    const trimmedCode = otp_code.trim();

    this.modalState.set({
      status: 'cargando',
      title: 'Verificando código',
      subtitle: 'Comprobando tus datos con el servidor...'
    });

    if (this.isPasswordResetMode()) {
      const normalizedEmail = trimmedEmail.toLowerCase();
      this.authService
        .verifyPasswordResetCode({ email: normalizedEmail, otp_code: trimmedCode })
        .subscribe({
          next: (response) => {
            this.passwordResetState.setResetSession(normalizedEmail, response.reset_token);
            this.modalState.set({
              status: 'exito',
              title: '¡Código verificado!',
              subtitle:
                response.message ||
                'Código verificado correctamente. Ahora puedes crear una nueva contraseña.'
            });

            this.scheduleModalClose(() => {
              this.router.navigate(['/auth/reset-password']);
            }, 1500);
          },
          error: (err) => {
            const errorMsg =
              err.error?.error ||
              err.error?.detail ||
              err.error?.message ||
              'El código de verificación es inválido o ha expirado. Por favor, inténtalo de nuevo.';

            this.errorMessage.set(errorMsg);
            this.modalState.set({
              status: 'error',
              title: 'Error de verificación',
              subtitle: errorMsg
            });

            this.scheduleModalClose(undefined, 3000);
          }
        });
      return;
    }

    this.authService.verifyEmail({ email: trimmedEmail, otp_code: trimmedCode }).subscribe({
      next: (response) => {
        this.modalState.set({
          status: 'exito',
          title: '¡Cuenta activada correctamente!',
          subtitle: response.message || 'Tu correo ha sido verificado con éxito. Redirigiendo al inicio de sesión...'
        });

        this.scheduleModalClose(() => {
          this.router.navigate(['/auth/login']);
        }, 2000);
      },
      error: (err) => {
        const errorMsg =
          err.error?.detail ||
          err.error?.message ||
          err.error?.error ||
          'El código de verificación es inválido o ha expirado. Por favor, inténtalo de nuevo.';

        this.errorMessage.set(errorMsg);

        this.modalState.set({
          status: 'error',
          title: 'Error de verificación',
          subtitle: errorMsg
        });

        this.scheduleModalClose(undefined, 3000);
      }
    });
  }

  resendCode(): void {
    if (this.resendCooldown() > 0 || this.isResending()) {
      return;
    }

    const email = this.formVerify.get('email')?.value?.trim();
    if (!email) {
      this.errorMessage.set('Por favor ingresa un correo electrónico válido para reenviar el código.');
      return;
    }

    this.isResending.set(true);
    this.errorMessage.set(null);
    this.resendSuccessMessage.set(null);

    if (this.isPasswordResetMode()) {
      const normalizedEmail = email.toLowerCase();
      this.authService.requestPasswordReset({ email: normalizedEmail }).subscribe({
        next: (response) => {
          this.isResending.set(false);
          this.passwordResetState.setEmail(normalizedEmail);
          const msg =
            response.message ||
            'Si el correo está registrado, hemos enviado un nuevo código de recuperación.';
          this.resendSuccessMessage.set(msg);

          this.modalState.set({
            status: 'exito',
            title: 'Solicitud enviada',
            subtitle: msg
          });

          this.scheduleModalClose(undefined, 2500);
          this.startCooldown(60);
        },
        error: (err) => {
          this.isResending.set(false);
          const errorMsg =
            err.error?.error ||
            err.error?.detail ||
            err.error?.message ||
            'No se pudo reenviar el código en este momento. Inténtalo más tarde.';

          this.errorMessage.set(errorMsg);
          this.modalState.set({
            status: 'error',
            title: 'Error al reenviar',
            subtitle: errorMsg
          });

          this.scheduleModalClose(undefined, 3000);
        }
      });
      return;
    }

    this.authService.resendOtp({ email }).subscribe({
      next: (response) => {
        this.isResending.set(false);
        const msg = response.message || 'Se ha enviado un nuevo código a tu correo institucional.';
        this.resendSuccessMessage.set(msg);

        this.modalState.set({
          status: 'exito',
          title: 'Código reenviado',
          subtitle: msg
        });

        this.scheduleModalClose(undefined, 2500);

        // Activar cooldown anti-spam de 60 segundos
        this.startCooldown(60);
      },
      error: (err) => {
        this.isResending.set(false);
        const errorMsg =
          err.error?.detail ||
          err.error?.message ||
          err.error?.error ||
          'No se pudo reenviar el código en este momento. Inténtalo más tarde.';

        this.errorMessage.set(errorMsg);

        this.modalState.set({
          status: 'error',
          title: 'Error al reenviar',
          subtitle: errorMsg
        });

        this.scheduleModalClose(undefined, 3000);
      }
    });
  }

  private scheduleModalClose(onAfterClose?: () => void, delayMs: number = 2500): void {
    if (this.modalTimeoutId) {
      clearTimeout(this.modalTimeoutId);
    }
    this.modalTimeoutId = setTimeout(() => {
      this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
      this.modalTimeoutId = null;
      onAfterClose?.();
    }, delayMs);
  }

  private startCooldown(seconds: number): void {
    if (this.cooldownInterval) {
      clearInterval(this.cooldownInterval);
    }
    this.resendCooldown.set(seconds);
    this.cooldownInterval = setInterval(() => {
      this.resendCooldown.update(current => {
        if (current <= 1) {
          if (this.cooldownInterval) {
            clearInterval(this.cooldownInterval);
          }
          return 0;
        }
        return current - 1;
      });
    }, 1000);
  }
}
