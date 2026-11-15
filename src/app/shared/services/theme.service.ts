import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly darkModeState = signal(this.root.classList.contains('dark'));

  readonly darkMode = this.darkModeState.asReadonly();

  toggle(): void {
    const darkMode = !this.darkModeState();

    this.root.classList.toggle('dark', darkMode);
    this.darkModeState.set(darkMode);
  }
}