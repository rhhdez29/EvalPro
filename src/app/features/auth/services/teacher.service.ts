import { inject, Injectable } from '@angular/core';
import { TeacherRegister } from '../models/teacher.inteface';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../../../environments/environments';

const httpOptions = {
  headers: new HttpHeaders({ 'Content-Type': 'application/json' })
};

@Injectable({
  providedIn: 'root'
})
export class MaestroService {

  http = inject(HttpClient);

  public registerTeacher(data: TeacherRegister): Observable<any> {
    return this.http.post<any>(`${environment.url_api}/teachers/`, data, httpOptions)
      .pipe(
        catchError((err: HttpErrorResponse) => throwError(() => err))
      );
  }
}
