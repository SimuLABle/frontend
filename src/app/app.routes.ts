import { Routes } from '@angular/router';
import { GatewayComponent } from './core/guards/services/layout/gateway/gateway.component';
import { HomePage } from './features/home/home.page';

export const routes: Routes = [
  {
    path: '',
    component: GatewayComponent,
    children: [
      {
        path: '',
        component: HomePage
      }
    ],

  }
];
