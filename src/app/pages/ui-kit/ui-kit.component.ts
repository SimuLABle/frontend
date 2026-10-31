import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TuiIcon } from '@taiga-ui/core';
import { ButtonComponent } from '../../ui/button';

@Component({
  selector: 'app-ui-kit',
  standalone: true,
  imports: [
    ButtonComponent,
    TuiIcon,
  ],
  templateUrl: './ui-kit.component.html',
  styleUrl: './ui-kit.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UiKitComponent {
  protected readonly darkMode = signal(false);

  protected toggleDarkMode(): void {
    this.darkMode.update((value) => !value);
  }
}
