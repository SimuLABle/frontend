
import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  effect,
  inject,
  Injectable,
  Injector,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, EMPTY, finalize, Subscription, timeout } from 'rxjs';

import { AuthSession } from '../auth.model';
import { AuthService } from '../auth.service';
import { AuthSessionChannel } from '../session/auth-session-channel';

const FOCUS_REFRESH_INTERVAL_MS = 30_000;
const RETRY_DELAY_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_TIMEOUT_MS = 2_147_483_647;

@Injectable({
  providedIn: 'root',
})
export class AuthSessionMonitor {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly sessionChannel = inject(AuthSessionChannel);

  private refreshSubscription: Subscription | null = null;

  private started = false;
  private refreshing = false;
  private lastRefreshAttempt = 0;

  private expirationTimer: ReturnType<typeof setTimeout> | null = null;

  start(): void {
    if (this.started || !this.document.defaultView) {
      return;
    }

    this.started = true;

    this.sessionChannel.start();

    this.sessionChannel.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.refreshSubscription?.unsubscribe();
        this.refresh(true);
      });

    effect((onCleanup) => {
      const session = this.authService.session();

      this.cancelExpirationTimer();

      if (session) {
        this.scheduleExpirationCheck(session);
      }

      onCleanup(() => this.cancelExpirationTimer());
    }, {
      injector: this.injector,
    });

    this.document.addEventListener(
      'visibilitychange',
      this.handleVisibilityChange,
    );

    this.document.defaultView.addEventListener(
      'focus',
      this.handleFocus,
    );

    this.destroyRef.onDestroy(() => {
      this.started = false;
      this.cancelExpirationTimer();

      this.document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityChange,
      );

      this.document.defaultView?.removeEventListener(
        'focus',
        this.handleFocus,
      );
    });
  }

  private readonly handleVisibilityChange = (): void => {
    if (this.document.visibilityState === 'visible') {
      this.refreshOnFocus();
    }
  };

  private readonly handleFocus = (): void => {
    this.refreshOnFocus();
  };

  private refreshOnFocus(): void {
    if (!this.authService.session()) {
      return;
    }

    const elapsed = Date.now() - this.lastRefreshAttempt;

    if (elapsed < FOCUS_REFRESH_INTERVAL_MS) {
      return;
    }

    this.refresh();
  }

  private scheduleExpirationCheck(session: AuthSession): void {
    this.cancelExpirationTimer();

    const expiresAt = Date.parse(session.session.expiresAt);

    if (!Number.isFinite(expiresAt)) {
      return;
    }

    const remaining = expiresAt - Date.now();

    const delay = Math.min(
      remaining > 0 ? remaining : RETRY_DELAY_MS,
      MAX_TIMEOUT_MS,
    );

    this.expirationTimer = setTimeout(() => {
      if (this.authService.session() !== session) {
        return;
      }

      if (expiresAt > Date.now()) {
        this.scheduleExpirationCheck(session);
        return;
      }

      if (this.refreshing) {
        this.scheduleExpirationCheck(session);
        return;
      }

      this.refresh();
    }, delay);
  }

  private cancelExpirationTimer(): void {
    if (this.expirationTimer !== null) {
      clearTimeout(this.expirationTimer);
      this.expirationTimer = null;
    }
  }

  private refresh(allowUnauthenticated = false): void {
    const currentSession = this.authService.session();

    if (this.refreshing || (!currentSession && !allowUnauthenticated)) {
      return;
    }

    this.refreshing = true;
    this.lastRefreshAttempt = Date.now();

    this.refreshSubscription = this.authService
      .getSession(currentSession)
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        catchError(() => EMPTY),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.refreshing = false;

          if (
            this.started &&
            !this.destroyRef.destroyed &&
            currentSession !== null &&
            this.authService.session() === currentSession &&
            Date.parse(currentSession.session.expiresAt) <= Date.now()
          ) {
            this.scheduleExpirationCheck(currentSession);
          }
        }),
      )
      .subscribe({
        next: (session) => {
          if (!session && currentSession) {
            void this.router.navigateByUrl('/login', {
              replaceUrl: true,
            });

            return;
          }

          if (session && !currentSession) {
            const path = this.router.url.split(/[?#]/)[0];

            if (path === '/login' || path === '/register') {
              void this.router.navigateByUrl('/', {
                replaceUrl: true,
              });
            }
          }
        },
      });
  }
}