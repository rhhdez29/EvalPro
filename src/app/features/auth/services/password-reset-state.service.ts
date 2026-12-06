import { computed, Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class PasswordResetStateService {
  private readonly _email = signal<string>('');
  private readonly _resetToken = signal<string>('');

  readonly email = this._email.asReadonly();
  readonly resetToken = this._resetToken.asReadonly();
  readonly hasValidResetSession = computed(
    () => this._email().trim().length > 0 && this._resetToken().trim().length > 0
  );

  setEmail(email: string): void {
    this._email.set(email.trim().toLowerCase());
  }

  setResetSession(email: string, resetToken: string): void {
    this._email.set(email.trim().toLowerCase());
    this._resetToken.set(resetToken.trim());
  }

  clear(): void {
    this._email.set('');
    this._resetToken.set('');
  }
}
