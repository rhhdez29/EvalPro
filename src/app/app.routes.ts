import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';
import { ExamGuard } from './core/guards/exam.guard';

export const routes: Routes = [

  // REDIRECCIÓN INICIAL
  {
    path: '',
    redirectTo: 'landing',
    pathMatch: 'full'
  },
  // LANDING PAGE
  {
    path: 'landing',
    loadComponent: () => import('./features/landing/pages/landing.component').then(m => m.LandingComponent),
  },
  // EXAMEN DEMO PÚBLICO (Accesible sin autenticación)
  {
    path: 'demo-exam',
    loadComponent: () => import('./features/dashboard/pages/shared-pages/exam-viewer/exam-viewer.component').then(m => m.ExamViewerComponent)
  },
  // MÓDULO DE AUTENTICACIÓN
  {
    path: 'auth',
    loadComponent: () => import('./features/auth/layouts/auth-layout/auth-layout.component').then(m => m.AuthLayoutComponent),
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      { path: 'login', loadComponent: () => import('./features/auth/pages/auth-login/auth-login.component').then(m => m.AuthLoginComponent) },
      { path: 'register', loadComponent: () => import('./features/auth/pages/auth-register/auth-register.component').then(m => m.AuthRegisterComponent) },
      { path: 'verify-email', loadComponent: () => import('./features/auth/components/verify-email/verify-email.component').then(m => m.VerifyEmailComponent) },
      { path: 'forgot-password', loadComponent: () => import('./features/auth/pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
      { path: 'reset-password', loadComponent: () => import('./features/auth/pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent) }
    ]
  },

  // MÓDULO PRINCIPAL (Dashboard / App)
  {
    path: 'home',
    loadComponent: () => import('./features/dashboard/layout/dashboard-layout/dashboard-layout.component').then(m => m.DashboardLayoutComponent),
    children: [

      // --- ZONA DE ADMINISTRADOR ---
      {
        path: 'admin',
        canActivate: [roleGuard(['administrador'])],
        children: [
          { path: 'validation', loadComponent: () => import('./features/dashboard/pages/admin/teacher-validation/teacher-validation.component').then(m => m.TeacherValidationComponent) },
          { path: 'subjects', loadComponent: () => import('./features/dashboard/pages/admin/subject-management/subject-management.component').then(m => m.SubjectManagementComponent) },
          { path: 'users-list', loadComponent: () => import('./features/dashboard/pages/admin/users-list/users-list.component').then(m => m.UsersListComponent) },
          { path: 'exam/:id', loadComponent: () => import('./features/dashboard/pages/shared-pages/exam-viewer/exam-viewer.component').then(m => m.ExamViewerComponent) },
          { path: 'exam/:id/grade/:studentId', loadComponent: () => import('./features/dashboard/pages/shared-pages/exam-viewer/exam-viewer.component').then(m => m.ExamViewerComponent) },
          { path: 'exam/:id/results', loadComponent: () => import('./features/dashboard/pages/teacher/exam-results/exam-results.component').then(m => m.ExamResultsComponent) }
        ]
      },

      // --- ZONA DE PROFESOR ---
      {
        path: 'teacher',
        canActivate: [roleGuard(['maestro', 'administrador'])],
        children: [
          { path: 'subjects', loadComponent: () => import('./features/dashboard/pages/teacher/subjects/subjects.component').then(m => m.SubjectsComponent) },
          { path: 'stats', loadComponent: () => import('./features/dashboard/pages/teacher/teacher-stats/teacher-stats.component').then(m => m.TeacherStatsComponent) },
          { path: 'exam/:id', loadComponent: () => import('./features/dashboard/pages/shared-pages/exam-viewer/exam-viewer.component').then(m => m.ExamViewerComponent) },
          { path: 'exam/:id/grade/:studentId', loadComponent: () => import('./features/dashboard/pages/shared-pages/exam-viewer/exam-viewer.component').then(m => m.ExamViewerComponent) },
          { path: 'exam/:id/results', loadComponent: () => import('./features/dashboard/pages/teacher/exam-results/exam-results.component').then(m => m.ExamResultsComponent) }
        ]
      },

      // --- ZONA DE ALUMNO ---
      {
        path: 'student',
        canActivate: [roleGuard(['alumno'])],
        children: [
          { path: 'classes', loadComponent: () => import('./features/dashboard/pages/student/classes/classes.component').then(m => m.ClassesComponent) },
          { path: 'performance', loadComponent: () => import('./features/dashboard/pages/student/student-performance/student-performance.component').then(m => m.StudentPerformanceComponent) },
          { path: 'exam/:id', canDeactivate: [ExamGuard], loadComponent: () => import('./features/dashboard/pages/shared-pages/exam-viewer/exam-viewer.component').then(m => m.ExamViewerComponent) }
        ]
      },

      // --- ZONA COMPARTIDA (Shared) ---
      {
        path: 'settings',
        canActivate: [roleGuard(['administrador', 'maestro', 'alumno'])],
        loadComponent: () => import('./features/dashboard/pages/shared-pages/settings/settings.component').then(m => m.SettingsComponent)
      },
      {
        path: 'subject/:id',
        canActivate: [roleGuard(['administrador', 'maestro', 'alumno'])],
        loadComponent: () => import('./features/dashboard/pages/shared-pages/subject-detail/subject-detail.component').then(m => m.SubjectDetailComponent)
      },

    ]
  },

  { path: '**', redirectTo: 'landing' },

];
