import { Routes } from '@angular/router';
import { GatewayComponent } from './layout/gateway/gateway.component';
import { HomePage } from './pages/home/home.page';
import { UiKitComponent } from './pages/ui-kit/ui-kit.component';

export const routes: Routes = [
  {
    path: '',
    component: GatewayComponent,
    children: [
      {
        path: '',
        component: HomePage
      },
      {
        path: 'ui-kit',
        component: UiKitComponent
      },
    ],

  }
];
