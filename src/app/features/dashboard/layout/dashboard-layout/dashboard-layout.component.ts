import { Component, computed, effect, inject, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { LucideAngularModule, Bell, Menu } from 'lucide-angular';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs/operators';
import { SidebarComponent } from '../../components/sidebar/sidebar.component';
import { LoadingModalComponent } from '../../../../shared/components/loading-modal/loading-modal.component';
import { ModalState } from '../../../../core/models/ModalState';
import { ThemeService } from '../../../../core/services/theme.service';
import { FacadeService } from '../../../../core/services/facade.service';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, LucideAngularModule, LoadingModalComponent],
  templateUrl: './dashboard-layout.component.html'
})
export class DashboardLayoutComponent implements OnDestroy {
  readonly icons = { Bell, Menu };
  private router = inject(Router);
  private themeService = inject(ThemeService);
  private facadeService = inject(FacadeService);

  isSidebarOpen = signal<boolean>(false);
  modalState = signal<ModalState>({ status: 'oculto', title: '', subtitle: '' });

  constructor() {
    // El modo oscuro solo se aplica a Profesor/Administrador (se reevalúa si cambia el rol)
    effect(() => {
      this.themeService.setRoleContext(this.facadeService.userRole());
    });
  }

  ngOnDestroy(): void {
    // Al salir del dashboard (logout, landing, auth) se vuelve a modo claro
    this.themeService.clearRoleContext();
  }

  onModalStateChange(state: ModalState): void {
    this.modalState.set(state);
  }

  toggleSidebar(): void {
    this.isSidebarOpen.update(v => !v);
  }

  closeSidebar(): void {
    this.isSidebarOpen.set(false);
  }

  // Escuchamos los cambios de URL para actualizar el Título automáticamente
  private currentUrl = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(event => (event as NavigationEnd).urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );

  pageTitle = computed(() => {
    const url = this.currentUrl();

    if (url.includes('validation')) return 'Validación de Profesores';
    if (url.includes('teacher/subjects')) return 'Mis Materias';
    if (url.includes('admin/subjects') || url.includes('subjects')) return 'Gestión de Materias';
    if (url.includes('users-list')) return 'Usuarios';
    if (url.includes('teacher/stats')) return 'Estadísticas';
    if (url.includes('classes')) return 'Mis Clases';
    if (url.includes('performance')) return 'Mi Rendimiento';
    if (url.includes('subject/')) return 'Detalle de Materia';
    if (url.includes('exam/') && url.includes('results')) return 'Resultados del Examen';
    if (url.includes('settings')) return 'Configuración';

    return 'Panel Principal';
  });
}
