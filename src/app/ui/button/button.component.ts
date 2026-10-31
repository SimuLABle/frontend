import { Component, Input } from '@angular/core';
import { TuiButton, type TuiSizeXL, type TuiSizeXS } from '@taiga-ui/core';

@Component({
  selector: 'app-button',
  standalone: true,
  imports: [TuiButton],
  templateUrl: './button.component.html',
  styleUrl: './button.component.less',
})
export class ButtonComponent {
  @Input() size: TuiSizeXS | TuiSizeXL = 'm';
  @Input() appearance = 'primary';
  @Input() disabled: boolean = false;
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
}