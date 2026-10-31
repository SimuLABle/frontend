import { Component, Input } from '@angular/core';
import { TuiSizeS, TuiSizeXL } from '@taiga-ui/core';
import { TuiBadge } from '@taiga-ui/kit';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [TuiBadge],
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.less',
})
export class BadgeComponent {
  @Input() size: TuiSizeS | TuiSizeXL = 'm';
  @Input() appearance = 'primary';
  @Input() iconStart = '';
  @Input() iconEnd = '';
}
