import { Component, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { StudentService } from '../../services/student.service';

import {
  LucideAngularModule,
  GraduationCap, Mail, Lock, User, ArrowRight,
  Upload, CheckCircle, BookOpen, Briefcase, Hash, CircleX, Eye, EyeOff, AlertCircle
} from 'lucide-angular';
import { OnlyNumbersDirective } from '../../../../shared/directives/only-numbers.directive';
import { OnlyLettersDirective } from '../../../../shared/directives/only-letters.directive';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, FormsModule, ReactiveFormsModule, FormGroup, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { CAREERS, SEMESTERS } from '../../../../shared/constants/academic-data';
import { FormUtilsService } from '../../../../shared/utils/form-utils.service';
import { LoadingModalComponent } from '../../../../shared/components/loading-modal/loading-modal.component';
import { PasswordStrengthMeterComponent } from '../../../../shared/components/password-strength-meter/password-strength-meter.component';
import { PasswordUserInputs } from '../../../../shared/utils/password-strength.utils';

@Component({
  selector: 'app-student-form',
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    RouterLink,
    OnlyLettersDirective,
    OnlyNumbersDirective,
    ReactiveFormsModule,
    LoadingModalComponent,
    PasswordStrengthMeterComponent
  ],
  templateUrl: './student-form.component.html',
})
export class StudentFormComponent {

  studentService = inject(StudentService);
  route = inject(Router);
  private fb = inject(FormBuilder);
  formUtils = inject(FormUtilsService);

  // --- STATE (Signals) ---
  modalStatus = signal<'oculto' | 'cargando' | 'exito' | 'error'>('oculto');
  messageModal1 = signal<string>('');
  messageModal2 = signal<string>('');
  showPassword = signal(false);
  serverErrors = signal<string[]>([]);

  touchedFields = signal<Set<string>>(new Set());

  // Cuando tenga datos, lanzará la petición.
  registerPayload = signal<any>(null);

  formStudent: FormGroup = this.fb.group({
    rol: ['alumno'],
    first_name: ['', [Validators.required]],
    last_name: ['', [Validators.required]],
    email: ['', [Validators.required, /*this.formUtils.strictEmailValidator()*/]],
    password: ['', [Validators.required, Validators.minLength(8), this.formUtils.notNumericOnlyPasswordValidator()]],
    id_student: ['', [Validators.required, Validators.minLength(9)]],
    career: ['', [Validators.required]],
    semester: ['', [Validators.required]]
  });

  private formValues = toSignal(
    this.formStudent.valueChanges.pipe(startWith(this.formStudent.getRawValue())),
    { initialValue: this.formStudent.getRawValue() }
  );

  passwordValue = computed(() => this.formValues().password ?? '');
  passwordUserInputs = computed<PasswordUserInputs>(() => ({
    firstName: this.formValues().first_name,
    lastName: this.formValues().last_name,
    email: this.formValues().email,
  }));

  // --- DATA ---
  listCareers = CAREERS;
  listSemesters = SEMESTERS;


  // --- ICONS ---
  readonly icons = {
    GraduationCap, Mail, Lock, User, ArrowRight,
    Upload, CheckCircle, BookOpen, Briefcase, Hash, CircleX, Eye, EyeOff, AlertCircle
  };

  constructor() { }

  // --- METHODS ---


  togglePassword() {
    this.showPassword.update(v => !v);
  }


  register() {
    if (this.modalStatus() === 'cargando') {
      return;
    }

    this.serverErrors.set([]);

    if (this.formStudent.invalid) {
      this.formStudent.markAllAsTouched();
      return;
    }
    const rawData = this.formStudent.getRawValue();

    this.modalStatus.set('cargando');
    this.messageModal1.set('Cargando');
    this.messageModal2.set('Estamos procesando tu solicitud...');

    this.studentService.registerStudent(rawData).subscribe({
      next: () => {
        this.modalStatus.set('exito');
        this.messageModal1.set('¡Registro exitoso!');
        this.messageModal2.set('Hemos enviado un código a tu correo institucional');

        setTimeout(() => {
          this.modalStatus.set('oculto');
          this.route.navigate(['/auth/verify-email'], { queryParams: { email: rawData.email } });
        }, 1500);

      },
      error: (err: HttpErrorResponse) => {
        const errors = this.extractServerErrors(err);
        this.serverErrors.set(errors);

        this.modalStatus.set('error');
        this.messageModal1.set('Uy, algo salió mal...');
        this.messageModal2.set(errors[0]);

        setTimeout(() => {
          this.modalStatus.set('oculto');
        }, 3000);
      }
    });

  }

  private extractServerErrors(err: HttpErrorResponse): string[] {
    if (err?.status === 0) {
      return ['No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.'];
    }

    const body = err?.error;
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
      if (Array.isArray(body.errors)) {
        pushMessage(body.errors);
      } else if (body.errors && typeof body.errors === 'object') {
        for (const fieldErrors of Object.values(body.errors)) {
          pushMessage(fieldErrors);
        }
      }

      if (messages.length === 0) {
        pushMessage(body.message);
        pushMessage(body.error);
        pushMessage(body.detail);
      }
    } else if (typeof body === 'string') {
      pushMessage(body);
    }

    if (messages.length === 0) {
      return ['Hubo un error al registrar tu cuenta.'];
    }

    return messages;
  }
}

