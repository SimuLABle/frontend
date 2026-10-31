import { Component, Input } from '@angular/core';
import { TuiExpand } from '@taiga-ui/core';
import { TuiAccordion } from '@taiga-ui/kit';

@Component({
  selector: 'app-accordion',
  standalone: true,
  imports: [TuiAccordion, TuiExpand],
  templateUrl: './accordion.component.html',
  styleUrl: './accordion.component.less',
})
export class AccordionComponent {
  @Input() title = '';
  @Input() open = false;
  @Input() iconStart = '';
  @Input() iconEnd = '@tui.chevron-down';
}
