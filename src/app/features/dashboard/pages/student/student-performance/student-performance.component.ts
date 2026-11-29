import { Component, computed, inject, PLATFORM_ID, afterNextRender } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';
import { EMPTY } from 'rxjs';
import {
  LucideAngularModule,
  TrendingUp,
  Award,
  CheckCircle2,
  XCircle,
  BookOpen,
  Calendar,
  GraduationCap,
  Clock,
  ArrowUpRight,
  BarChart2,
  AlertCircle
} from 'lucide-angular';
import { StudentService } from '../../../services/student.service';
import { StudentStatsResponse } from '../../../models/student-stats.interface';

@Component({
  selector: 'app-student-performance',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RouterLink],
  templateUrl: './student-performance.component.html'
})
export class StudentPerformanceComponent {
  private studentService = inject(StudentService);
  private platformId = inject(PLATFORM_ID);

  readonly icons = {
    TrendingUp,
    Award,
    CheckCircle2,
    XCircle,
    BookOpen,
    Calendar,
    GraduationCap,
    Clock,
    ArrowUpRight,
    BarChart2,
    AlertCircle
  };

  // Carga reactiva con rxResource usando stream
  statsResource = rxResource<StudentStatsResponse, undefined>({
    stream: () =>
      isPlatformBrowser(this.platformId) ? this.studentService.getStudentStats() : EMPTY
  });

  stats = computed<StudentStatsResponse | undefined>(() =>
    this.statsResource.hasValue() ? this.statsResource.value() : undefined
  );
  isLoading = computed(() => this.statsResource.isLoading());
  hasError = computed(() => !!this.statsResource.error());

  constructor() {
    afterNextRender(() => {
      if (!this.statsResource.isLoading() && !this.statsResource.hasValue()) {
        this.statsResource.reload();
      }
    });
  }

  reload() {
    this.statsResource.reload();
  }
}
