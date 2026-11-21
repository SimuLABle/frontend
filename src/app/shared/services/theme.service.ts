import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly root = this.document.documentElement;
  private readonly browser = this.document.defaultView;
  private readonly darkModeState = signal(this.getInitialDarkMode());

  readonly darkMode = this.darkModeState.asReadonly();

  constructor() {
    this.root.classList.toggle('dark', this.darkModeState());
  }

  toggle(): void {
    const darkMode = !this.darkModeState();

    this.root.classList.toggle('dark', darkMode);
    this.darkModeState.set(darkMode);
    this.browser?.localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }

  private getInitialDarkMode(): boolean {
    const savedTheme = this.browser?.localStorage.getItem('theme');

    if (savedTheme === 'dark' || savedTheme === 'light') {
      return savedTheme === 'dark';
    }

    return this.browser?.matchMedia('(prefers-color-scheme: dark)').matches ?? false;
  }
}