import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TuiButton } from '@taiga-ui/core';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [TuiButton, RouterLink],
  template: `
    <div>
      <button tuiButton appearance="primary" type="button" [routerLink]="['/ui-kit']">Primary</button>
    </div>
  `,
})
export class HomePage { }