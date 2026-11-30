import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, throwError } from 'rxjs';
import { environment } from '../../../../environments/environments';

const httpOptions = {
  headers: new HttpHeaders({ 'Content-Type': 'application/json' })
};

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  constructor() { }

  private http = inject(HttpClient);

  public registerStudent(data: any): Observable<any> {
    return this.http.post<any>(`${environment.url_api}/students/`, data, httpOptions)
      .pipe(
        catchError((err: HttpErrorResponse) => throwError(() => err))
      );
  }

}
