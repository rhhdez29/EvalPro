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
  Users,
  BarChart2,
  AlertCircle,
  GraduationCap
} from 'lucide-angular';
import { TeacherService } from '../../../services/teacher.service';
import { TeacherPerformanceStatsResponse } from '../../../models/teacher-stats.interface';
import { LoadingInformationComponent } from '../../../../../shared/components/loading-information/loading-information.component';

@Component({
  selector: 'app-teacher-stats',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RouterLink, LoadingInformationComponent],
  templateUrl: './teacher-stats.component.html'
})
export class TeacherStatsComponent {
  private teacherService = inject(TeacherService);
  private platformId = inject(PLATFORM_ID);

  readonly icons = {
    TrendingUp,
    Award,
    CheckCircle2,
    XCircle,
    BookOpen,
    Users,
    BarChart2,
    AlertCircle,
    GraduationCap
  };

  // Carga reactiva de estadísticas del profesor
  statsResource = rxResource<TeacherPerformanceStatsResponse, undefined>({
    stream: () =>
      isPlatformBrowser(this.platformId) ? this.teacherService.getPerformanceStats() : EMPTY
  });

  stats = computed<TeacherPerformanceStatsResponse | undefined>(() =>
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
