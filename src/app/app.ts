import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TuiRoot } from '@taiga-ui/core';

@Component({
  imports: [RouterOutlet, TuiRoot, TuiRoot],
  selector: 'app-root',
  template: `
    <tui-root>
      <router-outlet />
    </tui-root>
  `,
})
export class App {
  protected readonly title = signal('frontend');
}
