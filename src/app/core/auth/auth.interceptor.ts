import {
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const url = request.url.split('?')[0];

  const isApiRequest = url.startsWith('/api/');
  const isAuthRequest = url.startsWith('/api/auth/');
  const isSessionRequest = url === '/api/auth/get-session';

  if (!isApiRequest || (isAuthRequest && !isSessionRequest)) {
    return next(request);
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  const sessionAtRequest = authService.session();

  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        sessionAtRequest !== null &&
        authService.session() === sessionAtRequest
      ) {
        authService.clearSession();

        void router.navigateByUrl('/login', {
          replaceUrl: true,
        });
      }

      return throwError(() => error);
    }),
  );
};