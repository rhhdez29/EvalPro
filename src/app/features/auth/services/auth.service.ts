import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environments';

export interface VerifyEmailRequest {
  email: string;
  otp_code: string;
}

export interface ResendOtpRequest {
  email: string;
}

export interface AuthResponse {
  message?: string;
  detail?: string;
  [key: string]: any;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export interface ChangePasswordResponse {
  message: string;
  token?: string;
}

export interface PasswordResetRequestPayload {
  email: string;
}

export interface PasswordResetVerifyPayload {
  email: string;
  otp_code: string;
}

export interface PasswordResetVerifyResponse {
  message: string;
  reset_token: string;
}

export interface PasswordResetConfirmPayload {
  email: string;
  reset_token: string;
  new_password: string;
  confirm_password: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = environment.url_api;

  public verifyEmail(payload: VerifyEmailRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/api/auth/verify-email/`, payload);
  }

  public resendOtp(payload: ResendOtpRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/api/auth/resend-otp/`, payload);
  }

  public changePassword(payload: ChangePasswordPayload): Observable<ChangePasswordResponse> {
    return this.http.post<ChangePasswordResponse>(`${this.apiUrl}/api/auth/change-password/`, payload);
  }

  public requestPasswordReset(payload: PasswordResetRequestPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/api/auth/password-reset/request/`, payload);
  }

  public verifyPasswordResetCode(
    payload: PasswordResetVerifyPayload
  ): Observable<PasswordResetVerifyResponse> {
    return this.http.post<PasswordResetVerifyResponse>(
      `${this.apiUrl}/api/auth/password-reset/verify/`,
      payload
    );
  }

  public confirmPasswordReset(payload: PasswordResetConfirmPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/api/auth/password-reset/confirm/`, payload);
  }
}
