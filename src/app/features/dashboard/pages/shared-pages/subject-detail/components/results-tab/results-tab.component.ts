import { Component, afterNextRender, computed, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';
import { EMPTY } from 'rxjs';
import {
  LucideAngularModule,
  Search,
  AlertTriangle,
  ExternalLink,
  Users,
  FileText,
  Clock,
  CheckCircle2,
  MinusCircle,
} from 'lucide-angular';

import { SubjectService } from '../../../../../services/subject.service';
import { FacadeService } from '../../../../../../../core/services/facade.service';
import { LoadingInformationComponent } from '../../../../../../../shared/components/loading-information/loading-information.component';
import {
  MatrixCellResult,
  MatrixStudentRow,
  SubjectResultsMatrix,
} from '../../../../../models/subject-results-matrix.interface';

@Component({
  selector: 'app-results-tab',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, LoadingInformationComponent],
  templateUrl: './results-tab.component.html',
})
export class ResultsTabComponent {
  subjectId = input.required<string>();

  private subjectService = inject(SubjectService);
  private router = inject(Router);
  private facadeService = inject(FacadeService);
  private platformId = inject(PLATFORM_ID);

  readonly icons = {
    Search,
    AlertTriangle,
    ExternalLink,
    Users,
    FileText,
    Clock,
    CheckCircle2,
    MinusCircle,
  };

  searchQuery = signal('');

  matrixResource = rxResource<SubjectResultsMatrix, string>({
    params: () => this.subjectId(),
    stream: ({ params }) =>
      isPlatformBrowser(this.platformId)
        ? this.subjectService.getSubjectResultsMatrix(params)
        : EMPTY,
  });

  matrixData = computed<SubjectResultsMatrix | undefined>(() =>
    this.matrixResource.hasValue() ? this.matrixResource.value() : undefined
  );

  exams = computed(() => this.matrixData()?.exams ?? []);
  students = computed(() => this.matrixData()?.students ?? []);

  filteredStudents = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const allStudents = this.students();
    if (!query) return allStudents;

    return allStudents.filter(
      (student) =>
        student.full_name.toLowerCase().includes(query) ||
        (student.enrollment_id || '').toLowerCase().includes(query) ||
        (student.email || '').toLowerCase().includes(query)
    );
  });

  constructor() {
    afterNextRender(() => {
      if (!this.matrixResource.isLoading() && !this.matrixResource.hasValue()) {
        this.matrixResource.reload();
      }
    });
  }

  updateSearchQuery(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  getCellResult(student: MatrixStudentRow, examId: number): MatrixCellResult {
    return (
      student.results?.[String(examId)] ?? {
        score: 0,
        status: 'not_submitted',
      }
    );
  }

  openExamResults(examId: number): void {
    const role = this.facadeService.userRole();
    const prefix = role === 'administrador' ? '/home/admin/exam' : '/home/teacher/exam';
    this.router.navigate([prefix, examId, 'results']);
  }
}
