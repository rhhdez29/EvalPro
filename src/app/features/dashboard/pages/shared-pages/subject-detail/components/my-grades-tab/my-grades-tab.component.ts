import { Component, input, computed, inject, PLATFORM_ID, afterNextRender } from '@angular/core';
import { CommonModule, DatePipe, isPlatformBrowser } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { SubjectService } from '../../../../../services/subject.service';
import { LoadingInformationComponent } from '../../../../../../../shared/components/loading-information/loading-information.component';
import { EMPTY, map } from 'rxjs';

@Component({
  selector: 'app-my-grades-tab',
  standalone: true,
  imports: [CommonModule, LoadingInformationComponent],
  providers: [DatePipe],
  templateUrl: './my-grades-tab.component.html'
})
export class MyGradesTabComponent {
  subjectId = input.required<string>();

  private subjectService = inject(SubjectService);
  private platformId = inject(PLATFORM_ID);

  grades = rxResource<any[], string>({
    params: () => this.subjectId(),
    stream: ({ params }) =>
      isPlatformBrowser(this.platformId)
        ? this.subjectService.getStudentGrades(params).pipe(
            map((response: any): any[] => {
              if (!response) return [];
              if (Array.isArray(response)) return response;
              if (response.results && Array.isArray(response.results)) return response.results;
              return [];
            })
          )
        : EMPTY
  });

  gradesData = computed(() =>
    this.grades.hasValue() ? this.grades.value() : undefined
  );
  gradesList = computed(() => this.gradesData() ?? []);

  // Contadores
  completedCount = computed(() => this.gradesList().filter((g: any) => g.status === 'completed').length);
  pendingGradingCount = computed(() => this.gradesList().filter((g: any) => g.status === 'needs_grading').length);
  annulledCount = computed(() => this.gradesList().filter((g: any) => g.status === 'annulled_by_fraud').length);

  constructor() {
    afterNextRender(() => {
      if (!this.grades.isLoading() && !this.grades.hasValue()) {
        this.grades.reload();
      }
    });
  }

  getBadgeLabel(status: string): string {
    const labels: Record<string, string> = {
      'completed': 'Completado',
      'needs_grading': 'En Calificación',
      'annulled_by_fraud': 'Anulado por fraude'
    };
    return labels[status] || status;
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Sin fecha';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getScoreDisplay(grade: any): string {
    if (grade.status === 'annulled_by_fraud') return '0.00';
    if (grade.status === 'needs_grading') return 'Pendiente';
    return grade.score !== null ? grade.score : '-';
  }
}
