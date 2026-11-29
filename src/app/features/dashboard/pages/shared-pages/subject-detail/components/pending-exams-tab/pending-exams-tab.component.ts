import { Component, input, signal, computed, inject, PLATFORM_ID, afterNextRender } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideAngularModule, AlertCircle } from 'lucide-angular';
import { SubjectService } from '../../../../../services/subject.service';
import { PendingExams } from '../../../../../models/RESTExamResponse.interface';
import { EMPTY, map } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-pending-exams-tab',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  providers: [DatePipe], // Proveedor para formatear fechas en el HTML
  templateUrl: './pending-exams-tab.component.html'
})
export class PendingExamsTabComponent {
  // Entrada
  subjectId = input.required<string>();

  private subjectService = inject(SubjectService);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  readonly icons = { AlertCircle };

  // Estado Modal Anti-fraude
  showAntiFraudModal = signal(false);
  selectedExamId = signal<number | null>(null);

  // Carga reactiva de exámenes del alumno
  exams = rxResource({
    params: () => this.subjectId(),
    stream: ({ params }) =>
      isPlatformBrowser(this.platformId)
        ? this.subjectService.getStudentExams(params).pipe(
            map((response: any) => {
              if (!response) return [];
              if (Array.isArray(response)) return response;
              if (response.results && Array.isArray(response.results)) return response.results;
              return [];
            })
          )
        : EMPTY
  });

  examsList = computed(() =>
    this.exams.hasValue() ? this.exams.value() : []
  );
  isLoading = computed(() => this.exams.isLoading());
  hasError = computed(() => !!this.exams.error());

  // Contadores calculados (Reactivos)
  availableCount = computed(() => this.examsList().filter((e: any) => e.status === 'available').length);
  inProgressCount = computed(() => this.examsList().filter((e: any) => e.status === 'in-progress').length);
  overdueCount = computed(() => this.examsList().filter((e: any) => e.status === 'overdue').length);
  annulledCount = computed(() => this.examsList().filter((e: any) => e.status === 'annulled').length);

  constructor() {
    afterNextRender(() => {
      if (!this.exams.isLoading() && !this.exams.hasValue()) {
        this.exams.reload();
      }
    });
  }

  reload() {
    this.exams.reload();
  }

  // --- Helpers para la Vista ---

  getBadgeLabel(status: PendingExams['status']): string {
    const labels: Record<PendingExams['status'], string> = {
      'available': 'Disponible',
      'in-progress': 'En Progreso',
      'overdue': 'Vencido',
      'annulled': 'Anulado',
      'needs_grading': 'En Calificación',
      'completed': 'Completado'
    };
    return labels[status];
  }

  formatRelativeDate(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Vencido';
    if (diffDays === 0) return 'Vence hoy';
    if (diffDays === 1) return 'Vence mañana';
    return `Vence en ${diffDays} días`;
  }

  // --- Acciones ---

  openWarning(examId: number) {
    this.selectedExamId.set(examId);
    this.showAntiFraudModal.set(true);
  }

  closeWarning() {
    this.showAntiFraudModal.set(false);
    this.selectedExamId.set(null);
  }

  confirmStartExam() {
    const examId = this.selectedExamId();
    if (examId !== null) {
      this.showAntiFraudModal.set(false);
      window.focus();
      this.router.navigate([`/home/student/exam/${examId}`]);
    }
  }

  handleContinueExam(examId: string) {
    console.log('Continuando examen:', examId);
    // TODO: Navegar a la interfaz de toma de examen (Router)
  }
}
