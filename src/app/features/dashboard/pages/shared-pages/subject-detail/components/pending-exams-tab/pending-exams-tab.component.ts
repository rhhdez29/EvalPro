import { Component, input, signal, computed, inject, PLATFORM_ID, afterNextRender } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { SubjectService } from '../../../../../services/subject.service';
import { PendingExams } from '../../../../../models/RESTExamResponse.interface';
import { LoadingInformationComponent } from '../../../../../../../shared/components/loading-information/loading-information.component';
import { EMPTY, map } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-pending-exams-tab',
  standalone: true,
  imports: [CommonModule, LoadingInformationComponent],
  providers: [DatePipe], // Proveedor para formatear fechas en el HTML
  templateUrl: './pending-exams-tab.component.html'
})
export class PendingExamsTabComponent {
  // Entrada
  subjectId = input.required<string>();

  private subjectService = inject(SubjectService);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  // Estado Modal Anti-fraude
  showAntiFraudModal = signal(false);
  selectedExamId = signal<number | null>(null);

  // Carga reactiva de exámenes del alumno
  exams = rxResource<any[], string>({
    params: () => this.subjectId(),
    stream: ({ params }) =>
      isPlatformBrowser(this.platformId)
        ? this.subjectService.getStudentExams(params).pipe(
            map((response: any): any[] => {
              if (!response) return [];
              if (Array.isArray(response)) return response;
              if (response.results && Array.isArray(response.results)) return response.results;
              return [];
            })
          )
        : EMPTY
  });

  examsData = computed(() =>
    this.exams.hasValue() ? this.exams.value() : undefined
  );
  examsList = computed(() => this.examsData() ?? []);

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

  formatRelativeDate(dateString: string, status?: string, referenceNow: Date = new Date()): string {
    if (!dateString) return '';

    const trimmed = dateString.trim();
    let dueDate: Date;

    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [year, month, day] = trimmed.split('-').map(Number);
      dueDate = new Date(year, month - 1, day, 23, 59, 59, 999);
    } else {
      dueDate = new Date(trimmed);
    }

    if (Number.isNaN(dueDate.getTime())) return '';

    const MS_PER_DAY = 1000 * 60 * 60 * 24;
    const dueDayUtc = Date.UTC(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate());
    const todayUtc = Date.UTC(referenceNow.getFullYear(), referenceNow.getMonth(), referenceNow.getDate());
    const calendarDiffDays = Math.round((dueDayUtc - todayUtc) / MS_PER_DAY);
    const isPast = dueDate.getTime() < referenceNow.getTime() || status === 'overdue';

    if (calendarDiffDays === -1) return 'Venció ayer';
    if (calendarDiffDays < -1) return `Venció hace ${Math.abs(calendarDiffDays)} días`;
    if (calendarDiffDays === 0) return isPast ? 'Venció hoy' : 'Vence hoy';
    if (status === 'overdue') return 'Vencido';
    if (calendarDiffDays === 1) return 'Vence mañana';
    return `Vence en ${calendarDiffDays} días`;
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
