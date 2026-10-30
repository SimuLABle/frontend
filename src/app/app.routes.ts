import { Routes } from '@angular/router';
import { GatewayComponent } from './layout/gateway/gateway.component';
import { HomePage } from './pages/home/home.page';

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
