import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthRole } from '../auth.model';
import { AuthService } from '../auth.service';

export function roleGuard(...roles: AuthRole[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    if (!authService.hasRole(...roles)) {
      return router.createUrlTree(['/']);
    }

    return true;
  };
}