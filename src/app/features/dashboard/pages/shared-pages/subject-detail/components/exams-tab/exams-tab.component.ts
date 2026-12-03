import { Component, computed, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { rxResource } from '@angular/core/rxjs-interop';
import { EMPTY } from 'rxjs';

import {
  LucideAngularModule,
  Plus,
  Calendar,
  Clock,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  List,
  FileText,
} from 'lucide-angular';

import { ExamService } from '../../../../../services/exam.service';
import { ExamBase, ExamDetail } from '../../../../../models/RESTExamResponse.interface';

import { CreateExamFormComponent } from "../exam-builder/create-exam-form/create-exam-form.component";
import { LoadingInformationComponent } from "../../../../../../../shared/components/loading-information/loading-information.component";
import { DeleteModalComponent } from "../../../../../../../shared/components/delete-modal/delete-modal.component";
import { ModalState } from '../../../../../../../core/models/ModalState';
import { LoadingModalComponent } from "../../../../../../../shared/components/loading-modal/loading-modal.component";
import { PaginationComponent } from '../../../../../../../shared/components/pagination/pagination.component';
import { Router } from '@angular/router';
import { FacadeService } from '../../../../../../../core/services/facade.service';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-exams-tab',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    CreateExamFormComponent,
    LoadingInformationComponent,
    DeleteModalComponent,
    LoadingModalComponent,
    PaginationComponent,
  ],
  templateUrl: './exams-tab.component.html'
})
export class ExamsTabComponent {

  subjectId = input.required<string>();

  private examService  = inject(ExamService);
  private platformId   = inject(PLATFORM_ID);
  private router       = inject(Router);
  private facadeService = inject(FacadeService);

  // Paginación
  currentPage = signal(1);

  // Estados
  showCreateForm   = signal(false);
  isModalOpen      = signal(false);
  isModalDeleteOpen = signal(false);
  isEditExam       = signal(false);
  examToEdit       = signal<ExamDetail | null>(null);
  isPreviewMode    = signal(false);
  viewExam         = signal(false);

  modalState = signal<ModalState>({
    status: 'oculto',
    title: '',
    subtitle: ''
  });

  // rxResource reactivo a subjectId + currentPage
  examsResource = rxResource({
    params: () => ({ subjectId: this.subjectId(), page: this.currentPage() }),
    stream: ({ params }) =>
      isPlatformBrowser(this.platformId)
        ? this.examService.getExamsBySubject(params.subjectId, params.page)
        : EMPTY,
  });

  examsData = computed(() =>
    this.examsResource.hasValue() ? this.examsResource.value().results : undefined
  );

  // Paginación computed
  totalCount  = computed(() => this.examsResource.hasValue() ? this.examsResource.value().count : 0);
  totalPages  = computed(() => Math.max(1, Math.ceil(this.totalCount() / PAGE_SIZE)));
  hasNext     = computed(() => this.examsResource.hasValue() ? !!this.examsResource.value().next : false);
  hasPrevious = computed(() => this.examsResource.hasValue() ? !!this.examsResource.value().previous : false);

  isExamsEmpty = computed(() =>
    this.examsResource.hasValue() ? this.examsResource.value().results.length === 0 : false
  );

  // Iconos
  readonly icons = { Plus, Calendar, Clock, MoreVertical, Edit, Trash2, Eye, List, FileText };

  private idExam: number | null = null;
  messageDelete = '¿Estás seguro de que deseas eliminar este examen? Esta acción no se puede deshacer.';

  // --- PAGINACIÓN ---
  onPageChange(page: number): void {
    this.currentPage.set(page);
  }

  // En Angular evitamos devolver JSX/HTML desde el TS. Solo devolvemos las clases CSS.
  getStatusClasses(status: ExamBase['status']): string {
    const styles = {
      draft: 'bg-gray-100 text-gray-700 border-gray-300',
      scheduled: 'bg-blue-100 text-blue-700 border-blue-300',
      published: 'bg-green-100 text-green-700 border-green-300',
      closed: 'bg-red-100 text-red-700 border-red-300',
    };
    return styles[status];
  }

  getStatusLabel(status: ExamBase['status']): string {
    const labels: Record<ExamBase['status'], string> = {
      draft: 'Borrador',
      scheduled: 'Programado',
      published: 'Publicado',
      closed: 'Cerrado',
    };
    return labels[status] ?? status;
  }

  openCreateExamModal(id: number | null) {
    this.idExam = id;
    this.showCreateForm.set(true);

    if (id) {
      this.isEditExam.set(true);
      this.examService.getExamByID(id).subscribe({
        next: (exam) => {
          this.examToEdit.set(exam as ExamDetail);
        },
        error: (err) => {
          console.error(err);
        }
      });
    }
  }

  closeCreateExamModal() {
    this.showCreateForm.set(false);
    this.isEditExam.set(false);
    this.examToEdit.set(null);
    this.examsResource.reload();
  }

  openViewer(examId: number) {
    const role = this.facadeService.userRole();
    let url = '';
    switch (role) {
      case 'maestro':      url = `/home/teacher/exam/${examId}`; break;
      case 'administrador': url = `/home/admin/exam/${examId}`; break;
    }
    this.router.navigate([url]);
  }

  openResults(examId: number) {
    const role = this.facadeService.userRole();
    let url = '';
    if (role === 'maestro') {
      url = `/home/teacher/exam/${examId}/results`;
    } else if (role === 'administrador') {
      url = `/home/admin/exam/${examId}/results`;
    }
    this.router.navigate([url]);
  }

  openDeleteModal(id: number) {
    this.idExam = id;
    this.isModalDeleteOpen.set(true);
  }

  closeDeleteModal() {
    this.isModalDeleteOpen.set(false);
  }

  deleteExam() {
    this.closeDeleteModal();
    this.modalState.set({
      status: 'cargando',
      title: 'Eliminando examen...',
      subtitle: 'Por favor espere.'
    });

    this.examService.deleteExam(this.idExam!).subscribe({
      next: () => {
        this.modalState.set({ status: 'exito', title: 'Examen eliminado correctamente.', subtitle: '' });
        setTimeout(() => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
          this.currentPage.set(1); // Reset a página 1 tras eliminar
        }, 3000);
      },
      error: (err) => {
        this.modalState.set({ status: 'error', title: 'Error al eliminar el examen.', subtitle: err });
        setTimeout(() => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
        }, 3000);
      }
    });
  }

  changeStatus(id: number) {
    if (!this.examsResource.hasValue()) return;

    const exam = this.examsResource.value().results.find(e => e.id === id);
    if (!exam) return;

    this.examService.changeStatus(id, exam.status).subscribe({
      next: () => {
        this.modalState.set({ status: 'exito', title: 'Estado del examen cambiado correctamente.', subtitle: '' });
        setTimeout(() => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
          // recargar datos
          this.examsResource.reload();
        }, 3000);
      },
      error: (err) => {
        this.modalState.set({ status: 'error', title: 'Error al cambiar el estado del examen.', subtitle: err });
        setTimeout(() => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
        }, 3000);
      }
    });
  }
}
