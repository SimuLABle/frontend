import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { filter, map, switchMap, tap } from 'rxjs';

import { AuthRole, AuthSession } from './auth.model';
import { AuthSessionChannel } from './session/auth-session-channel';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/auth';
  private readonly sessionChannel = inject(AuthSessionChannel);

  readonly session = signal<AuthSession | null>(null);

  readonly isAuthenticated = computed(() => this.session() !== null);

  hasRole(...roles: AuthRole[]): boolean {
    const role = this.session()?.user.role;

    return roles.some((allowedRole) => allowedRole === role);
  }

  clearSession(): void {
    this.session.set(null);
  }

  getSession(expectedSession?: AuthSession | null) {
    return this.http
      .get<AuthSession | null>(`${this.apiUrl}/get-session`, {
        withCredentials: true,
      })
      .pipe(
        filter(() =>
          expectedSession === undefined ||
          this.session() === expectedSession,
        ),
        tap((session) => this.session.set(session)),
      );
  }

  signIn(identifier: string, password: string) {
    const isEmail = identifier.includes('@');

    const endpoint = isEmail
      ? '/sign-in/email'
      : '/sign-in/username';

    const body = isEmail
      ? { email: identifier, password }
      : { username: identifier, password };

    return this.http
      .post(
        `${this.apiUrl}${endpoint}`,
        body,
        { withCredentials: true },
      )
      .pipe(
        switchMap(() => this.getSession()),
        tap((session) => {
          if (session) {
            this.sessionChannel.notify();
          }
        }),
      );
  }

  signOut() {
    return this.http
      .post(
        `${this.apiUrl}/sign-out`,
        {},
        { withCredentials: true },
      )
      .pipe(
        tap(() => {
          this.clearSession();
          this.sessionChannel.notify();
        }),
        map(() => null),
      );
  }

  signUp(name: string, username: string, email: string, password: string) {
    return this.http
      .post(
        `${this.apiUrl}/sign-up/email`,
        {
          name,
          username,
          displayUsername: username,
          email,
          password,
        },
        { withCredentials: true },
      )
      .pipe(
        switchMap(() => this.getSession()),
        tap((session) => {
          if (session) {
            this.sessionChannel.notify();
          }
        }),
      );
  }

  isUsernameAvailable(username: string) {
    return this.http.post<{ available: boolean }>(
      `${this.apiUrl}/is-username-available`,
      { username },
      { withCredentials: true },
    );
  }
}