import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TuiButton, TuiIcon, TuiInput } from '@taiga-ui/core';
import { finalize } from 'rxjs';

import { AuthSession } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { getAuthErrorMessage } from '../../core/auth/errors/auth.errors';
import { DEVTOOLS_ENABLED } from '../../devtools/devtools.routes';
import { ThemeService } from '../../shared/services/theme.service';

@Component({
  selector: 'app-header',
  imports: [
    RouterLink,
    RouterLinkActive,
    TuiButton,
    TuiIcon,
    TuiInput,
  ],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  protected readonly theme = inject(ThemeService);

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly devToolsEnabled = DEVTOOLS_ENABLED;
  protected readonly session = this.authService.session;
  protected readonly loggingOut = signal(false);

  private readonly logoutFailure = signal<{
    session: AuthSession;
    message: string;
  } | null>(null);

  protected readonly logoutError = computed(() => {
    const failure = this.logoutFailure();

    return failure && failure.session === this.session()
      ? failure.message
      : null;
  });

  protected logout(): void {
    const currentSession = this.session();

    if (this.loggingOut() || !currentSession) {
      return;
    }

    this.logoutFailure.set(null);
    this.loggingOut.set(true);

    this.authService
      .signOut()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loggingOut.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl('/login', {
            replaceUrl: true,
          });
        },
        error: (error: HttpErrorResponse) => {
          this.logoutFailure.set({
            session: currentSession,
            message: getAuthErrorMessage(error, 'signOut'),
          });
        },
      });
  }
}