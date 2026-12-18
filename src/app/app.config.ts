import {
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideTaiga, tuiAssetsPathProvider } from '@taiga-ui/core';
import { catchError, firstValueFrom, of } from 'rxjs';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { AuthSessionMonitor } from './core/auth/session/auth-session.monitor';
import { AuthService } from './core/auth/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),

    provideHttpClient(
      withInterceptors([authInterceptor]),
    ),

    provideAppInitializer(() => {
      const authService = inject(AuthService);
      const sessionMonitor = inject(AuthSessionMonitor);

      return firstValueFrom(
        authService.getSession().pipe(
          catchError(() => of(null)),
        ),
      ).then(() => {
        sessionMonitor.start();
      });
    }),

    provideTaiga(),
    tuiAssetsPathProvider('assets/taiga-ui/icons'),
  ],
};