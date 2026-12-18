import { JsonPipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TuiButton, TuiIcon } from '@taiga-ui/core';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-session-inspector-page',
  imports: [JsonPipe, TuiButton, TuiIcon],
  templateUrl: './session-inspector.page.html',
})
export class SessionInspectorPage {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly lastRefresh = signal<string | null>(null);

  protected readonly isAuthenticated = this.authService.isAuthenticated;

  protected readonly sessionData = computed(() => {
    const auth = this.authService.session();

    if (!auth) {
      return null;
    }

    return {
      user: {
        id: auth.user.id,
        name: auth.user.name,
        username: auth.user.username,
        displayUsername: auth.user.displayUsername,
        email: auth.user.email,
        emailVerified: auth.user.emailVerified,
        role: auth.user.role,
        banned: auth.user.banned,
        image: auth.user.image,
      },
      session: {
        userId: auth.session.userId,
        expiresAt: auth.session.expiresAt,
      },
    };
  });

  protected refresh(): void {
    if (this.loading()) {
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.getSession().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: () => {
        this.lastRefresh.set(new Date().toLocaleString('fr-FR'));
      },
      error: () => {
        this.errorMessage.set(
          'Impossible de récupérer la session. Les données affichées peuvent être obsolètes.',
        );
      },
    });
  }
}