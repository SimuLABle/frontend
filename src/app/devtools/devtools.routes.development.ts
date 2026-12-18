import { Routes } from '@angular/router';

export const DEVTOOLS_ENABLED = true;

export const DEVTOOLS_ROUTES: Routes = [
  {
    path: 'devtools/session',
    loadComponent: () =>
      import('./session-inspector/session-inspector.page')
        .then((m) => m.SessionInspectorPage),
  },
];

export const DEVTOOLS_STANDALONE_ROUTES: Routes = [
  {
    path: 'devtools/ui-kit',
    loadComponent: () =>
      import('./ui-kit/ui-kit.component')
        .then((m) => m.UiKitComponent),
  },
];

