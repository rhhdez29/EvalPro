import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { finalize, startWith } from 'rxjs';
import {
  LucideAngularModule,
  User,
  Mail,
  Shield,
  Building,
  GraduationCap,
  Lock,
  Key,
  Eye,
  EyeOff,
  Save,
  Moon,
  Globe,
  CheckCircle,
  AlertCircle,
  IdCard
} from 'lucide-angular';

import { FacadeService } from '../../../../../core/services/facade.service';
import { FormUtilsService } from '../../../../../shared/utils/form-utils.service';
import { LoadingModalComponent } from '../../../../../shared/components/loading-modal/loading-modal.component';
import { PasswordStrengthMeterComponent } from '../../../../../shared/components/password-strength-meter/password-strength-meter.component';
import { PasswordUserInputs } from '../../../../../shared/utils/password-strength.utils';
import { ThemeService } from '../../../../../core/services/theme.service';
import { AuthService, ChangePasswordPayload } from '../../../../auth/services/auth.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    ReactiveFormsModule,
    LoadingModalComponent,
    PasswordStrengthMeterComponent
  ],
  templateUrl: './settings.component.html'
})
export class SettingsComponent implements OnDestroy {
  private facadeService = inject(FacadeService);
  private authService = inject(AuthService);
  private themeService = inject(ThemeService);
  private fb = inject(FormBuilder);
  public formUtils = inject(FormUtilsService);

  private modalTimeoutId: ReturnType<typeof setTimeout> | null = null;

  // Iconos
  readonly icons = {
    User,
    Mail,
    Shield,
    Building,
    GraduationCap,
    Lock,
    Key,
    Eye,
    EyeOff,
    Save,
    Moon,
    Globe,
    CheckCircle,
    AlertCircle,
    IdCard
  };

  // Datos del Usuario
  currentUser = this.facadeService.currentUser;
  userRole = this.facadeService.userRole;

  fullName = computed(() => {
    const user = this.currentUser();
    if (!user) return 'Usuario';
    const first = user.first_name || '';
    const last = user.last_name || '';
    return `${first} ${last}`.trim() || 'Usuario';
  });

  roleLabel = computed(() => {
    const role = this.userRole();
    if (role === 'maestro') return 'Profesor';
    if (role === 'alumno') return 'Estudiante';
    if (role === 'administrador') return 'Administrador';
    return role || 'Usuario';
  });

  userIdentifier = computed(() => {
    const user = this.currentUser() as any;
    if (!user) return 'N/A';
    return user.id_teacher || user.id_student || (user.id ? String(user.id) : 'N/A');
  });

  identifierLabel = computed(() => {
    const role = this.userRole();
    if (role === 'maestro') return 'Número de Empleado';
    if (role === 'alumno') return 'Matrícula';
    return 'ID de Usuario';
  });

  academicInfo = computed(() => {
    const user = this.currentUser() as any;
    if (!user) return null;
    if (user.faculty) {
      return { label: 'Facultad', value: user.faculty };
    }
    if (user.career) {
      const sem = user.semester ? ` (${user.semester})` : '';
      return { label: 'Carrera', value: `${user.career}${sem}` };
    }
    return null;
  });

  // Visibilidad de contraseñas
  showCurrentPassword = signal(false);
  showNewPassword = signal(false);
  showConfirmPassword = signal(false);

  toggleCurrentPassword() {
    this.showCurrentPassword.update((val) => !val);
  }

  toggleNewPassword() {
    this.showNewPassword.update((val) => !val);
  }

  toggleConfirmPassword() {
    this.showConfirmPassword.update((val) => !val);
  }

  // Validador de coincidencia de contraseña
  private passwordsMatchValidator(control: AbstractControl): ValidationErrors | null {
    const newPass = control.get('newPassword')?.value;
    const confirmPass = control.get('confirmPassword')?.value;
    if (!newPass || !confirmPass) return null;
    return newPass === confirmPass ? null : { passwordMismatch: true };
  }

  // Validador para evitar que la nueva contraseña sea igual a la actual
  private differentPasswordValidator(control: AbstractControl): ValidationErrors | null {
    const currentPass = control.get('currentPassword')?.value;
    const newPass = control.get('newPassword')?.value;
    if (!currentPass || !newPass) return null;
    return currentPass !== newPass ? null : { sameAsCurrentPassword: true };
  }

  // Formulario reactivo para Cambio de Contraseña
  passwordForm: FormGroup = this.fb.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8), this.formUtils.notNumericOnlyPasswordValidator()]],
      confirmPassword: ['', [Validators.required, Validators.minLength(8)]]
    },
    {
      validators: [this.passwordsMatchValidator, this.differentPasswordValidator]
    }
  );

  private passwordFormValues = toSignal(
    this.passwordForm.valueChanges.pipe(startWith(this.passwordForm.getRawValue())),
    { initialValue: this.passwordForm.getRawValue() }
  );

  newPasswordValue = computed(() => this.passwordFormValues()?.newPassword ?? '');

  passwordUserInputs = computed<PasswordUserInputs>(() => {
    const user = this.currentUser();
    return {
      firstName: user?.first_name ?? '',
      lastName: user?.last_name ?? '',
      email: user?.email ?? '',
    };
  });

  get isConfirmPasswordMismatch(): boolean {
    const confirmCtrl = this.passwordForm.get('confirmPassword');
    return !!(
      this.passwordForm.hasError('passwordMismatch') &&
      confirmCtrl?.touched &&
      confirmCtrl?.value
    );
  }

  get isNewPasswordSameAsCurrent(): boolean {
    const newPassCtrl = this.passwordForm.get('newPassword');
    return !!(
      this.passwordForm.hasError('sameAsCurrentPassword') &&
      newPassCtrl?.touched &&
      newPassCtrl?.value
    );
  }

  // Estado y feedback de cambio de contraseña
  isChangingPassword = signal(false);
  passwordErrorMessages = signal<string[]>([]);
  passwordSuccessMessage = signal<string>('');

  // Modal feedback
  modalStatus = signal<'oculto' | 'cargando' | 'exito' | 'error'>('oculto');
  modalMessage1 = signal<string>('');
  modalMessage2 = signal<string>('');

  ngOnDestroy(): void {
    if (this.modalTimeoutId) {
      clearTimeout(this.modalTimeoutId);
      this.modalTimeoutId = null;
    }
  }

  onPasswordSubmit() {
    if (this.isChangingPassword()) {
      return;
    }

    this.passwordErrorMessages.set([]);
    this.passwordSuccessMessage.set('');

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.getRawValue();
    const payload: ChangePasswordPayload = {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword
    };

    this.isChangingPassword.set(true);
    this.modalStatus.set('cargando');
    this.modalMessage1.set('Actualizando contraseña...');
    this.modalMessage2.set('Por favor espera un momento');

    this.authService
      .changePassword(payload)
      .pipe(finalize(() => this.isChangingPassword.set(false)))
      .subscribe({
        next: (response) => {
          if (response.token) {
            this.facadeService.updateToken(response.token);
          }

          this.passwordForm.reset();
          this.showCurrentPassword.set(false);
          this.showNewPassword.set(false);
          this.showConfirmPassword.set(false);
          this.passwordErrorMessages.set([]);

          const successMsg = response.message || 'Tu contraseña se ha cambiado exitosamente.';
          this.passwordSuccessMessage.set(successMsg);

          this.modalStatus.set('exito');
          this.modalMessage1.set('¡Contraseña actualizada!');
          this.modalMessage2.set(successMsg);

          if (this.modalTimeoutId) {
            clearTimeout(this.modalTimeoutId);
          }
          this.modalTimeoutId = setTimeout(() => {
            this.modalStatus.set('oculto');
            this.modalMessage1.set('');
            this.modalMessage2.set('');
            this.modalTimeoutId = null;
          }, 1500);
        },
        error: (err: HttpErrorResponse) => {
          this.modalStatus.set('oculto');
          this.modalMessage1.set('');
          this.modalMessage2.set('');
          this.passwordErrorMessages.set(this.extractPasswordErrors(err));
        }
      });
  }

  private extractPasswordErrors(err: HttpErrorResponse): string[] {
    if (err.status === 0) {
      return ['No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.'];
    }

    const body = err.error;

    if (err.status === 401) {
      return [
        body?.detail ||
          body?.error ||
          'Tu sesión ha expirado o no es válida. Inicia sesión nuevamente.'
      ];
    }

    if (err.status === 403) {
      return [body?.detail || body?.error || 'No tienes permiso para realizar esta acción.'];
    }

    const messages: string[] = [];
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
        for (const fieldErrors of Object.values(body.errors)) {
          pushMessage(fieldErrors);
        }
      }

      if (messages.length === 0) {
        const knownFields = [
          'current_password',
          'new_password',
          'confirm_password',
          'non_field_errors'
        ];
        for (const field of knownFields) {
          if (field in body) {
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

    if (messages.length === 0) {
      return ['Ocurrió un error inesperado al actualizar la contraseña. Inténtalo de nuevo.'];
    }

    return messages;
  }

  // Tarjeta 3: Pantalla / Apariencia (conectada a ThemeService)
  darkMode = this.themeService.isDarkMode;
  canUseDarkMode = computed(() => {
    const role = this.userRole();
    return role === 'maestro' || role === 'administrador' || role === 'alumno';
  });
  selectedLanguage = signal('Español');
  languages = ['Español', 'Inglés', 'Francés', 'Alemán'];

  toggleDarkMode() {
    if (!this.canUseDarkMode()) return;
    this.themeService.toggleDarkMode();
  }

  onLanguageChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.selectedLanguage.set(select.value);
  }
}
