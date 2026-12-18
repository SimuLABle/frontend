import { AsyncValidatorFn } from '@angular/forms';
import { catchError, map, of, switchMap, timer } from 'rxjs';

import { AuthService } from '../auth.service';

export function usernameAvailabilityValidator(
  authService: AuthService,
): AsyncValidatorFn {
  return (control) => {
    return timer(500).pipe(
      switchMap(() =>
        authService.isUsernameAvailable(control.value),
      ),
      map(({ available }) =>
        available ? null : { usernameTaken: true },
      ),
      catchError(() =>
        of({ usernameCheckFailed: true }),
      ),
    );
  };
}