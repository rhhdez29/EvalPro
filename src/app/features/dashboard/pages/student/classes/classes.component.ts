import { Component, signal, computed, inject, PLATFORM_ID, afterNextRender } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';

import {
  LucideAngularModule,
  BookOpen,
  Users,
  Calendar,
  Clock,
  AlertCircle
} from 'lucide-angular';
import { rxResource } from '@angular/core/rxjs-interop';
import { EMPTY } from 'rxjs';
import { StudentService } from '../../../services/student.service';
import { FacadeService } from '../../../../../core/services/facade.service';
import { Student } from '../../../../../core/models/user.inteface';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';

export interface Class {
  id: string;
  name: string;
  code: string;
  teacher: string;
  schedule: string;
  nextExam?: string;
  color: string;
}

const PAGE_SIZE = 10;

@Component({
  selector: 'app-my-classes',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, PaginationComponent],
  templateUrl: './classes.component.html'
})
export class ClassesComponent {

  private router          = inject(Router);
  private studentService  = inject(StudentService);
  private facadeService   = inject(FacadeService);
  private platformId      = inject(PLATFORM_ID);

  readonly icons = { BookOpen, Users, Calendar, Clock, AlertCircle };

  // Paginación
  currentPage = signal(1);

  // ESTADO BASE
  studentData = computed(() => this.facadeService.currentUser() as Student);

  classes = rxResource({
    params: () => this.currentPage(),
    stream: ({ params: page }) =>
      isPlatformBrowser(this.platformId) ? this.studentService.getSubjects(page) : EMPTY
  });

  classesData = computed(() =>
    this.classes.hasValue() ? this.classes.value().results : []
  );
  isLoading = computed(() => this.classes.isLoading());
  hasError  = computed(() => !!this.classes.error());

  // Paginación computed
  totalCount  = computed(() => this.classes.hasValue() ? this.classes.value().count : 0);
  totalPages  = computed(() => Math.max(1, Math.ceil(this.totalCount() / PAGE_SIZE)));
  hasNext     = computed(() => this.classes.hasValue() ? !!this.classes.value().next : false);
  hasPrevious = computed(() => this.classes.hasValue() ? !!this.classes.value().previous : false);

  // Total global de clases inscritas (del backend)
  enrolledClassesCount = computed(() => this.classes.hasValue() ? this.classes.value().count : 0);

  constructor() {
    afterNextRender(() => {
      if (!this.classes.isLoading() && !this.classes.hasValue()) {
        this.classes.reload();
      }
    });
  }

  reload() {
    this.classes.reload();
  }

  // --- PAGINACIÓN ---
  onPageChange(page: number): void {
    this.currentPage.set(page);
  }

  // MÉTODOS
  handleClassClick(classId: string) {
    this.router.navigate([`home/subject/${classId}`]);
  }
}
