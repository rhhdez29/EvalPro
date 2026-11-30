import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';
import {
  LucideAngularModule,
  GraduationCap, Mail, Lock, User, ArrowRight,
  Upload, CheckCircle, BookOpen, Briefcase, Hash, CircleX, Eye, EyeOff, AlertCircle
} from 'lucide-angular';
import { OnlyLettersDirective } from '../../../../shared/directives/only-letters.directive';
import { OnlyNumbersDirective } from '../../../../shared/directives/only-numbers.directive';
import { TeacherRegister } from '../../models/teacher.inteface';
import { MaestroService } from '../../services/teacher.service';
import { FACULTIES } from '../../../../shared/constants/academic-data';
import { FormUtilsService } from '../../../../shared/utils/form-utils.service';
import { LoadingModalComponent } from '../../../../shared/components/loading-modal/loading-modal.component';
import { PasswordStrengthMeterComponent } from '../../../../shared/components/password-strength-meter/password-strength-meter.component';
import { PasswordUserInputs } from '../../../../shared/utils/password-strength.utils';


@Component({
  selector: 'app-teacher-form',
  imports: [CommonModule,
    FormsModule,
    LucideAngularModule,
    RouterLink,
    OnlyLettersDirective,
    OnlyNumbersDirective,
    ReactiveFormsModule,
    LoadingModalComponent,
    PasswordStrengthMeterComponent
  ],
  templateUrl: './teacher-form.component.html',
})
export class TeacherFormComponent {

  teacherService = inject(MaestroService);
  route = inject(Router);
  private fb = inject(FormBuilder);
  formUtils = inject(FormUtilsService);

  // --- STATE (Signals) ---
  uploadedFile = signal<File | null>(null);
  isDragging = signal(false);
  showPassword = signal(false);
  modalStatus = signal<'oculto' | 'cargando' | 'exito' | 'error'>('oculto');
  messageModal1 = signal<string>('');
  messageModal2 = signal<string>('');
  serverErrors = signal<string[]>([]);

  // --- DATA --

  listFaculties = FACULTIES;

  formTeacher = this.fb.group({
    rol: ['maestro'],
    first_name: ['', Validators.required],
    last_name: ['', Validators.required],
    email: ['', [Validators.required, /*this.formUtils.teacherEmailValidator()]*/]],
    password: ['', [Validators.required, Validators.minLength(8), this.formUtils.notNumericOnlyPasswordValidator()]],
    id_teacher: ['', [Validators.required, Validators.minLength(9)]],
    faculty: ['', Validators.required]
  });

  private formValues = toSignal(
    this.formTeacher.valueChanges.pipe(startWith(this.formTeacher.getRawValue())),
    { initialValue: this.formTeacher.getRawValue() }
  );

  passwordValue = computed(() => this.formValues().password ?? '');
  passwordUserInputs = computed<PasswordUserInputs>(() => ({
    firstName: this.formValues().first_name,
    lastName: this.formValues().last_name,
    email: this.formValues().email,
  }));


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

    if (this.formTeacher.invalid) {
      this.formTeacher.markAllAsTouched();
      return;
    }

    const rawData = this.formTeacher.getRawValue();
    const teacherData: TeacherRegister = {
      role: rawData.rol!,
      first_name: rawData.first_name!,
      last_name: rawData.last_name!,
      email: rawData.email!,
      password: rawData.password!,
      id_teacher: rawData.id_teacher!,
      faculty: rawData.faculty!
    };

    this.modalStatus.set('cargando');
    this.messageModal1.set('Cargando');
    this.messageModal2.set('Estamos procesando tu solicitud...');

    this.teacherService.registerTeacher(teacherData).subscribe({
      next: () => {
        this.modalStatus.set('exito');
        this.messageModal1.set('¡Registro exitoso!');
        this.messageModal2.set('Hemos enviado un código a tu correo institucional');

        setTimeout(() => {
          this.modalStatus.set('oculto');
          this.route.navigate(['/auth/verify-email'], { queryParams: { email: teacherData.email } });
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
