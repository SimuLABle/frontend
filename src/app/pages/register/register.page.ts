import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TuiButton, TuiIcon } from '@taiga-ui/core';

import { AuthService } from '../../core/auth/auth.service';
import { usernameAvailabilityValidator } from '../../core/auth/validators/auth.validators';
import { getAuthErrorMessage } from '../../core/auth/errors/auth.errors';
import { getPasswordStrength } from '../../core/auth/validators/password-strength';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TuiButton, TuiIcon],
  templateUrl: './register.page.html',
})
export class RegisterPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly showPassword = signal(false);

  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    username: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(30),
        Validators.pattern(/^[a-zA-Z0-9_.]+$/),
      ],
      asyncValidators: [
        usernameAvailabilityValidator(this.authService),
      ],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
  });

  private readonly formValue = toSignal(
    this.form.valueChanges,
    { initialValue: this.form.getRawValue() },
  );

  protected readonly passwordStrength = computed(() => {
    const { password, name, username, email } = this.formValue();

    if (!password || password.length < 8) {
      return 0;
    }

    return Math.max(
      1,
      getPasswordStrength(password, [
        name ?? '',
        username ?? '',
        email ?? '',
      ]),
    );
  });

  protected readonly passwordStrengthLabel = computed(() => {
    switch (this.passwordStrength()) {
      case 1:
        return 'Faible';
      case 2:
        return 'Moyen';
      case 3:
        return 'Bon';
      case 4:
        return 'Fort';
      default:
        return '';
    }
  });

  protected submit(): void {
    if (this.loading()) {
      return;
    }

    this.errorMessage.set(null);

    if (this.form.invalid || this.form.pending) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, username, email, password } = this.form.getRawValue();

    this.loading.set(true);

    this.authService.signUp(name, username, email, password).subscribe({
      next: (session) => {
        this.loading.set(false);

        if (session) {
          void this.router.navigateByUrl('/');
        } else {
          void this.router.navigateByUrl('/login');
        }
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(getAuthErrorMessage(err, 'signUp'));
      },
    });
  }
}