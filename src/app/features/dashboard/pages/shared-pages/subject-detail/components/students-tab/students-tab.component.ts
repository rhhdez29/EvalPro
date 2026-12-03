import { Component, input, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { EMPTY, finalize } from 'rxjs';
import * as pdfjsLib from 'pdfjs-dist';
import { SubjectService } from '../../../../../services/subject.service';
import { AddStudentModalComponent } from "./components/add-student-modal/add-student-modal.component";
import { StudentListBySubject } from '../../../../../models/student-list-by-subject';
import { BulkEnrollmentResponse, BulkEnrollmentStatus } from '../../../../../models/bulk-enrollment.interface';
import { LoadingInformationComponent } from "../../../../../../../shared/components/loading-information/loading-information.component";
import { LoadingModalComponent } from "../../../../../../../shared/components/loading-modal/loading-modal.component";
import { PaginationComponent } from '../../../../../../../shared/components/pagination/pagination.component';

pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

export interface Student {
  id: string;
  name: string;
  email: string;
  enrollment: string;
  avatar?: string;
}

const PAGE_SIZE = 10;

@Component({
  selector: 'students-tab',
  standalone: true,
  imports: [
    CommonModule,
    AddStudentModalComponent,
    LoadingInformationComponent,
    LoadingModalComponent,
    PaginationComponent,
  ],
  templateUrl: './students-tab.component.html'
})
export class StudentsTabComponent {
  // Entrada
  subjectId = input.required<string>();

  // Servicio
  subjectService = inject(SubjectService);
  private platformId = inject(PLATFORM_ID);

  // Paginación
  currentPage = signal(1);

  // Estado Local (Signals)
  uploadedFile    = signal<File | null>(null);
  isDragging      = signal<boolean>(false);
  extractedEmails = signal<string[]>([]);
  isExtracting    = signal<boolean>(false);
  isBulkEnrolling = signal<boolean>(false);
  bulkResult      = signal<BulkEnrollmentResponse | null>(null);
  bulkError       = signal<string | null>(null);
  searchQuery     = signal<string>('');
  isAddStudentModalOpen = signal<boolean>(false);
  loadingStatus = signal<'oculto' | 'cargando' | 'exito' | 'error'>('oculto');
  loadingMessage1 = signal<string>('');
  loadingMessage2 = signal<string>('');

  bulkNotAddedCount = computed(() => {
    const summary = this.bulkResult()?.summary;
    return summary ? summary.not_found + summary.not_eligible + summary.invalid : 0;
  });

  // rxResource reactivo a subjectId + currentPage
  students = rxResource({
    params: () => ({ subjectId: this.subjectId(), page: this.currentPage() }),
    stream: ({ params }) =>
      isPlatformBrowser(this.platformId)
        ? this.subjectService.getStudentsBySubject(params.subjectId, params.page)
        : EMPTY
  });

  studentsData = computed(() =>
    this.students.hasValue() ? this.students.value().results : undefined
  );

  // Paginación computed
  totalCount  = computed(() => this.students.hasValue() ? this.students.value().count : 0);
  totalPages  = computed(() => Math.max(1, Math.ceil(this.totalCount() / PAGE_SIZE)));
  hasNext     = computed(() => this.students.hasValue() ? !!this.students.value().next : false);
  hasPrevious = computed(() => this.students.hasValue() ? !!this.students.value().previous : false);

  // Filtrado reactivo dentro de la página actual
  filteredStudents = computed(() => {
    const query = this.searchQuery().toLowerCase();
    const results = this.students.hasValue() ? this.students.value().results : [];
    if (!query) return results;

    return results.filter(student =>
      student.name.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query) ||
      student.date_enrolled.toLowerCase().includes(query)
    );
  });

  // --- Paginación ---
  onPageChange(page: number): void {
    this.currentPage.set(page);
  }

  // --- Funciones para arrastrar y soltar archivos ---
  handleDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(true);
  }

  handleDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
  }

  handleDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging.set(false);
    if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
      const file = event.dataTransfer.files[0];
      this.uploadedFile.set(file);
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        this.extractEmailsFromPdf(file);
      }
    }
  }

  handleFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.uploadedFile.set(file);
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        this.extractEmailsFromPdf(file);
      }
    }
  }

  async extractEmailsFromPdf(file: File): Promise<void> {
    this.isExtracting.set(true);
    this.extractedEmails.set([]);
    this.bulkResult.set(null);
    this.bulkError.set(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
      const emailSet = new Set<string>();

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const annotations = await page.getAnnotations();

        for (const annotation of annotations) {
          const target: string = annotation?.url || annotation?.action || annotation?.unsafeUrl || '';
          if (typeof target === 'string' && target.toLowerCase().includes('mailto:')) {
            const rawEmails = target
              .replace(/^mailto:/i, '')
              .split('?')[0]
              .split(/[,;]+/);

            for (const item of rawEmails) {
              const cleanEmail = item.trim().toLowerCase();
              if (cleanEmail) {
                emailSet.add(cleanEmail);
              }
            }
          }
        }
      }

      this.extractedEmails.set(Array.from(emailSet));
    } catch (error) {
      console.error('Error al extraer correos del PDF:', error);
    } finally {
      this.isExtracting.set(false);
    }
  }

  // --- Acciones ---
  openModal() { this.isAddStudentModalOpen.set(true); }
  closeModal() { this.isAddStudentModalOpen.set(false); }

  addStudent(student: StudentListBySubject) {
    this.closeModal();
    this.loadingStatus.set('cargando');
    this.loadingMessage1.set('Agregando estudiante');
    this.loadingMessage2.set('Por favor espere...');

    this.subjectService.addStudentToSubject(this.subjectId(), student.email).subscribe({
      next: () => {
        this.loadingStatus.set('exito');
        this.loadingMessage1.set('Estudiante agregado');
        this.students.reload();

        setTimeout(() => {
          this.loadingStatus.set('oculto');
          this.loadingMessage1.set('');
          this.loadingMessage2.set('');
        }, 3000);
      },
      error: (error) => {
        this.loadingStatus.set('error');
        this.loadingMessage1.set('Error al agregar estudiante');
        this.loadingMessage2.set(error.message);

        setTimeout(() => {
          this.loadingStatus.set('oculto');
          this.loadingMessage1.set('');
          this.loadingMessage2.set('');
        }, 3000);
      }
    });
  }

  handleUpload() {
    const file = this.uploadedFile();
    if (file) {
      this.extractEmailsFromPdf(file);
    }
  }

  removeUploadedFile() {
    this.uploadedFile.set(null);
    this.extractedEmails.set([]);
    this.bulkResult.set(null);
    this.bulkError.set(null);
  }

  removeExtractedEmail(emailToRemove: string) {
    this.extractedEmails.update(emails => emails.filter(email => email !== emailToRemove));
  }

  confirmBulkEnrollment() {
    if (this.isBulkEnrolling() || this.extractedEmails().length === 0) {
      return;
    }

    const emailsToEnroll = [...this.extractedEmails()];
    this.isBulkEnrolling.set(true);
    this.bulkError.set(null);
    this.bulkResult.set(null);

    this.subjectService
      .bulkEnrollStudents(this.subjectId(), emailsToEnroll)
      .pipe(finalize(() => this.isBulkEnrolling.set(false)))
      .subscribe({
        next: (response) => {
          this.bulkResult.set(response);
          this.extractedEmails.set([]);
          this.uploadedFile.set(null);

          if (this.currentPage() !== 1) {
            this.currentPage.set(1);
          } else {
            this.students.reload();
          }
        },
        error: (err) => {
          this.bulkError.set(err?.message || 'Error al procesar la inscripción masiva.');
        }
      });
  }

  clearBulkResult() {
    this.bulkResult.set(null);
    this.bulkError.set(null);
  }

  getBulkStatusBadge(status: BulkEnrollmentStatus): { label: string; classes: string } {
    switch (status) {
      case 'enrolled':
        return {
          label: 'Inscrito',
          classes: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800'
        };
      case 'already_enrolled':
        return {
          label: 'Ya inscrito',
          classes: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800'
        };
      case 'not_found':
        return {
          label: 'No encontrado',
          classes: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800'
        };
      case 'not_eligible':
        return {
          label: 'No elegible',
          classes: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
        };
      case 'invalid':
        return {
          label: 'Inválido',
          classes: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800'
        };
    }
  }

  updateSearchQuery(event: Event) {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
  }

  removeStudent(studentId: string) {
    if (confirm('¿Estás seguro de que deseas eliminar a este estudiante de la materia?')) {
      this.loadingStatus.set('cargando');
      this.loadingMessage1.set('Eliminando estudiante');
      this.loadingMessage2.set('Por favor espere...');

      this.subjectService.removeStudentFromSubject(this.subjectId(), studentId).subscribe({
        next: () => {
          this.loadingStatus.set('exito');
          this.loadingMessage1.set('Estudiante eliminado');
          this.students.reload();

          setTimeout(() => {
            this.loadingStatus.set('oculto');
            this.loadingMessage1.set('');
            this.loadingMessage2.set('');
          }, 3000);
        },
        error: (error) => {
          this.loadingStatus.set('error');
          this.loadingMessage1.set('Error al eliminar estudiante');
          this.loadingMessage2.set(error.message);

          setTimeout(() => {
            this.loadingStatus.set('oculto');
            this.loadingMessage1.set('');
            this.loadingMessage2.set('');
          }, 3000);
        }
      });
    }
  }
}
