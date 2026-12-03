import { Component, signal, computed, inject, PLATFORM_ID, afterNextRender, linkedSignal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { rxResource } from '@angular/core/rxjs-interop';
import { EMPTY } from 'rxjs';
import { FacadeService } from '../../../../../core/services/facade.service';

import {
  LucideAngularModule,
  Plus,
  BookOpen,
  Users,
  FileText,
  MoreVertical,
  Edit,
  Trash2,
  AlertCircle,
  Eye
} from 'lucide-angular';

import { SubjectService } from '../../../services/subject.service';

import { FormSubjectComponent } from '../../../components/form-subject/form-subject.component';
import { CreateSubjectForm, EditSubjectForm, Subject } from '../../../models/subject.interface';
import { LoadingModalComponent } from '../../../../../shared/components/loading-modal/loading-modal.component';
import { LoadingInformationComponent } from "../../../../../shared/components/loading-information/loading-information.component";
import { DeleteModalComponent } from "../../../../../shared/components/delete-modal/delete-modal.component";
import { ModalState } from '../../../../../core/models/ModalState';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';



@Component({
  selector: 'app-my-subjects',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    FormSubjectComponent,
    LoadingModalComponent,
    LoadingInformationComponent,
    DeleteModalComponent,
    PaginationComponent,
  ],
  templateUrl: './subjects.component.html'
})
export class SubjectsComponent {

  private router = inject(Router);
  private subjectsService = inject(SubjectService);
  private platformId = inject(PLATFORM_ID);
  public facadeService = inject(FacadeService);

  currentUser = this.facadeService.currentUser;
  isAdmin = computed(() => this.facadeService.userRole() === 'administrador');

  isOwner(subject: any): boolean {
    const currentUserId = this.currentUser()?.id;
    if (!currentUserId || !subject) return false;
    const teacherId = subject.teacher_id ?? subject.created_by;
    return Number(teacherId) === Number(currentUserId);
  }

  PAGE_SIZE = computed(() => this.facadeService.userRole() === 'administrador' ? 10 : 6);

  currentPage      = signal(1);
  isLoading        = signal(false);
  isModalOpen      = signal(false);
  isModalDeleteOpen = signal(false);
  isEditModalOpen  = signal(false);
  subjectToEdit    = signal<EditSubjectForm | null>(null);

  // Modales
  modalState = signal<ModalState>({
    status: 'oculto',
    title: '',
    subtitle: ''
  });

  // rxResource reactivo a currentPage
  subjectsResource = rxResource({
    params: () => this.currentPage(),
    stream: ({ params: page }) =>
      isPlatformBrowser(this.platformId) ? this.subjectsService.getMySubjects(page) : EMPTY,
  });

  // rxResource de estadísticas (carga independiente)
  statsResource = rxResource({
    stream: () =>
      isPlatformBrowser(this.platformId) ? this.subjectsService.getTeacherStats() : EMPTY,
  });

  subjectsData = computed(() =>
    this.subjectsResource.hasValue() ? this.subjectsResource.value().results : undefined
  );

  statsData = computed(() =>
    this.statsResource.hasValue() ? this.statsResource.value() : undefined
  );

  subjects = linkedSignal(() =>
    this.subjectsResource.hasValue() ? this.subjectsResource.value().results : []
  );

  // Paginación
  totalCount  = computed(() => this.subjectsResource.hasValue() ? this.subjectsResource.value().count : 0);
  totalPages  = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.PAGE_SIZE())));
  hasNext     = computed(() => this.subjectsResource.hasValue() ? !!this.subjectsResource.value().next : false);
  hasPrevious = computed(() => this.subjectsResource.hasValue() ? !!this.subjectsResource.value().previous : false);

  isSubjectsEmpty = computed(() =>
    this.subjectsResource.hasValue() ? this.subjectsResource.value().results.length === 0 : false
  );

  // Mapeo de iconos para el HTML
  readonly icons = { Plus, BookOpen, Users, FileText, MoreVertical, Edit, Trash2, AlertCircle, Eye };

  messageDelete = '¿Estás seguro de que deseas eliminar esta materia? Esta acción no se puede deshacer.';
  private idSubject: number | null = null;

  constructor() {
    afterNextRender(() => {
      if (!this.subjectsResource.isLoading() && !this.subjectsResource.hasValue()) {
        this.subjectsResource.reload();
      }
      if (!this.statsResource.isLoading() && !this.statsResource.hasValue()) {
        this.statsResource.reload();
      }
    });
  }

  // --- PAGINACIÓN ---
  onPageChange(page: number): void {
    this.currentPage.set(page);
  }

  // --- MÉTODOS ---
  handleSubjectClick(subjectId: string, event?: Event) {
    if (event) event.stopPropagation();
    const subject = this.subjects().find(s => s.id.toString() === subjectId.toString());
    if (subject && !this.isOwner(subject)) {
      alert('No tienes permiso para gestionar el contenido de esta materia');
      return;
    }
    this.router.navigate([`home/subject/${subjectId}`]);
  }

  createSubjectData(data: CreateSubjectForm) {
    this.modalState.set({
      status: 'cargando',
      title: 'Cargando',
      subtitle: 'Estamos procesando tu solicitud...'
    });

    if (this.isEditModalOpen()) {
      this.subjectsService.updateSubject(this.idSubject!, data).subscribe({
        next: () => {
          this.closeCreateSubjectModal();
          this.modalState.set({
            status: 'exito',
            title: '¡Listo!',
            subtitle: 'Materia actualizada con éxito'
          });
          setTimeout(() => {
            this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
            this.subjectsResource.reload();
          }, 3000);
        },
        error: (err) => {
          this.modalState.set({
            status: 'error',
            title: 'Uy, algo salió mal...',
            subtitle: err.error?.detail || 'Hubo un error en el servidor'
          });
          setTimeout(() => {
            this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
          }, 3000);
        }
      });
    } else {
      this.subjectsService.createSubject(data).subscribe({
        next: () => {
          this.closeCreateSubjectModal();
          this.modalState.set({
            status: 'exito',
            title: '¡Listo!',
            subtitle: 'Materia creada con éxito'
          });
          setTimeout(() => {
            this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
            this.subjectsResource.reload();
          }, 3000);
        },
        error: (err) => {
          this.modalState.set({
            status: 'error',
            title: 'Uy, algo salió mal...',
            subtitle: err.error?.detail || 'Hubo un error en el servidor'
          });
          setTimeout(() => {
            this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
          }, 3000);
        }
      });
    }
  }

  handleMoreOptions(event: Event, subjectId: string) {
    event.stopPropagation();
  }

  deleteSubject() {
    this.modalState.set({
      status: 'cargando',
      title: 'Eliminando',
      subtitle: 'Estamos procesando tu solicitud...'
    });

    this.subjectsService.deleteSubject(this.idSubject!).subscribe({
      next: () => {
        this.modalState.set({
          status: 'exito',
          title: '¡Listo!',
          subtitle: 'Materia eliminada con éxito'
        });
        setTimeout(() => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
          this.currentPage.set(1); // Reset a página 1
        }, 3000);
      },
      error: (err) => {
        this.modalState.set({
          status: 'error',
          title: 'Uy, algo salió mal...',
          subtitle: err.error?.detail || 'Hubo un error en el servidor'
        });
        setTimeout(() => {
          this.modalState.set({ status: 'oculto', title: '', subtitle: '' });
        }, 3000);
      }
    });

    this.closeDeleteModal();
  }

  openCreateSubjectModal(event: Event | null, id: number | null, subject: EditSubjectForm | null) {
    if (event) event.stopPropagation();
    this.isModalOpen.set(true);
    if (id) {
      this.idSubject = id;
      this.isEditModalOpen.set(true);
      this.subjectToEdit.set(subject);
    } else {
      this.isEditModalOpen.set(false);
      this.subjectToEdit.set(null);
    }
  }

  closeCreateSubjectModal() {
    this.isModalOpen.set(false);
    this.isEditModalOpen.set(false);
    this.subjectToEdit.set(null);
  }

  openEditModal(event: Event, id: number, subject: EditSubjectForm) {
    event.stopPropagation();
    this.idSubject = id;
    this.isEditModalOpen.set(true);
    this.subjectToEdit.set(subject);
  }

  openDeleteModal(event: Event, id: number) {
    event.stopPropagation();
    this.idSubject = id;
    this.isModalDeleteOpen.set(true);
  }

  closeDeleteModal() {
    this.isModalDeleteOpen.set(false);
  }
}
