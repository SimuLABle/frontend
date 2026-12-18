import { Routes } from '@angular/router';

import { guestGuard } from './core/auth/guards/guest.guard';
import {
  DEVTOOLS_ROUTES,
  DEVTOOLS_STANDALONE_ROUTES,
} from './devtools/devtools.routes';
import { GatewayComponent } from './layout/gateway/gateway.component';
import { HomePage } from './pages/home/home.page';

export const routes: Routes = [
  ...DEVTOOLS_STANDALONE_ROUTES,
  {
    path: '',
    component: GatewayComponent,
    children: [
      {
        path: '',
        component: HomePage,
      },
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/login/login.page')
            .then((m) => m.LoginPage),
      },
      {
        path: 'register',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./pages/register/register.page')
            .then((m) => m.RegisterPage),
      },
      ...DEVTOOLS_ROUTES,
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];