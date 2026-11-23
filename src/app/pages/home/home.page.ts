import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TuiButton } from '@taiga-ui/core';
import { ThemeService } from '../../shared/services/theme.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [TuiButton, RouterLink],
  templateUrl: './home.page.html',
})
export class HomePage {
  protected readonly darkMode = inject(ThemeService).darkMode;
}