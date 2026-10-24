import { Component } from '@angular/core';
import { TuiButton } from '@taiga-ui/core';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [TuiButton],
  template: `
    <h1 class="text-2xl font-semibold">Home</h1>

    <button tuiButton appearance="primary" size="xs">Mon bouton Taiga-UI</button>
  `,
})
export class HomePage { }