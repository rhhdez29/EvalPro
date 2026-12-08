import { PaginationResult } from './PaginationResult';

export interface UserList {
  id: number;
  complete_name: string;
  email: string;
  role: 'administrador' | 'maestro' | 'alumno';
  status: boolean; // true = Activo, false = Inactivo
}

export interface UserRoleCounts {
  administrador: number;
  maestro: number;
  alumno: number;
}

export interface UsersListResponse extends PaginationResult<UserList> {
  role_counts?: UserRoleCounts;
}
