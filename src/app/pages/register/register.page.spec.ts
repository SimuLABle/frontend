import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest';

import { AuthService } from '../../core/auth/auth.service';
import { RegisterPage } from './register.page';

describe('RegisterPage', () => {
  let fixture: ComponentFixture<RegisterPage>;
  let navigateByUrl: MockInstance<Router['navigateByUrl']>;

  const authServiceMock = {
    signUp: vi.fn(),
    isUsernameAvailable: vi.fn(),
  };

  const validForm = {
    name: 'Test User',
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123',
  };

  const mockSession = {
    user: {
      id: 'user-1',
      name: 'Test User',
      username: 'testuser',
      email: 'test@example.com',
    },
    session: {
      id: 'session-1',
      userId: 'user-1',
    },
  };

  beforeEach(async () => {
    authServiceMock.signUp.mockReset();
    authServiceMock.isUsernameAvailable.mockReset();
    authServiceMock.isUsernameAvailable.mockReturnValue(of({ available: true }));

    authServiceMock.signUp.mockReturnValue(of(mockSession));

    await TestBed.configureTestingModule({
      imports: [RegisterPage],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();

    const router = TestBed.inject(Router);

    navigateByUrl = vi
      .spyOn(router, 'navigateByUrl')
      .mockResolvedValue(true);

    fixture = TestBed.createComponent(RegisterPage);
    fixture.detectChanges();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
  });

  afterEach(() => {
    fixture.destroy();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  function element<T extends HTMLElement>(selector: string): T {
    const root = fixture.nativeElement as HTMLElement;
    const result = root.querySelector<T>(selector);

    if (!result) {
      throw new Error(`Element not found: ${selector}`);
    }

    return result;
  }

  function fillInput(selector: string, value: string): void {
    const input = element<HTMLInputElement>(selector);

    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('blur'));

    fixture.detectChanges();
  }

  function fillForm(
    values: Partial<typeof validForm> = {},
  ): void {
    const form = { ...validForm, ...values };

    fillInput('#name', form.name);
    fillInput('#username', form.username);
    fillInput('#email', form.email);
    fillInput('#password', form.password);
    finishUsernameCheck();
  }

  function finishUsernameCheck(): void {
    vi.advanceTimersByTime(500);
    fixture.detectChanges();
  }

  function submitForm(): void {
    element<HTMLFormElement>('form').dispatchEvent(
      new Event('submit', {
        bubbles: true,
        cancelable: true,
      }),
    );

    fixture.detectChanges();
  }

  function pageText(): string {
    return (fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  describe('Rendering', () => {
    it('should create the page', () => {
      expect(fixture.componentInstance).toBeTruthy();
    });

    it('should display the registration title', () => {
      expect(element('h1').textContent?.trim()).toBe(
        'Inscription',
      );
    });

    it.each([
      '#name',
      '#username',
      '#email',
      '#password',
    ])('should initialize %s as empty', (selector) => {
      expect(
        element<HTMLInputElement>(selector).value,
      ).toBe('');
    });

    it('should not display validation errors initially', () => {
      expect(pageText()).not.toContain(
        "Le nom d'affichage est obligatoire.",
      );

      expect(pageText()).not.toContain(
        "Le nom d'utilisateur est obligatoire.",
      );

      expect(pageText()).not.toContain(
        "L'adresse email est obligatoire.",
      );

      expect(pageText()).not.toContain(
        'Le mot de passe est obligatoire.',
      );

    });

    it('should provide a link to the login page', () => {
      const link = element<HTMLAnchorElement>(
        'a[href="/login"]',
      );

      expect(link.textContent).toContain('Se connecter');
    });

    it('should configure password manager autocomplete', () => {
      expect(
        element('#username').getAttribute('autocomplete'),
      ).toBe('username');

      expect(
        element('#email').getAttribute('autocomplete'),
      ).toBe('email');

      expect(
        element('#password').getAttribute('autocomplete'),
      ).toBe('new-password');

    });
  });

  describe('Required fields', () => {
    it('should reject an entirely empty form', () => {
      submitForm();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        "Le nom d'affichage est obligatoire.",
      );

      expect(pageText()).toContain(
        "Le nom d'utilisateur est obligatoire.",
      );

      expect(pageText()).toContain(
        "L'adresse email est obligatoire.",
      );

      expect(pageText()).toContain(
        'Le mot de passe est obligatoire.',
      );

    });

    it('should require a display name', () => {
      fillForm({ name: '' });
      submitForm();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        "Le nom d'affichage est obligatoire.",
      );
    });

    it('should require a username', () => {
      fillForm({ username: '' });
      submitForm();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        "Le nom d'utilisateur est obligatoire.",
      );
    });

    it('should require an email', () => {
      fillForm({ email: '' });
      submitForm();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        "L'adresse email est obligatoire.",
      );
    });

    it('should require a password', () => {
      fillForm({ password: '' });
      submitForm();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        'Le mot de passe est obligatoire.',
      );
    });

  });

  describe('Username validation', () => {
    it.each([
      { username: 'ab', message: '3 caractères minimum.' },
      { username: 'a'.repeat(31), message: '30 caractères maximum.' },
      { username: 'user-name', message: 'Utilisez uniquement des lettres sans accent' },
      { username: 'user name', message: 'Utilisez uniquement des lettres sans accent' },
      { username: 'usérname', message: 'Utilisez uniquement des lettres sans accent' },
      { username: 'user@email', message: 'Utilisez uniquement des lettres sans accent' },
    ])('should reject invalid username $username', ({ username, message }) => {
      fillForm({ username });
      submitForm();
      expect(element('#username-status').textContent).toContain(message);
      expect(element('#username').getAttribute('aria-invalid')).toBe('true');
      expect(authServiceMock.isUsernameAvailable).not.toHaveBeenCalled();
      expect(authServiceMock.signUp).not.toHaveBeenCalled();
    });

    it.each(['abc', 'a'.repeat(30), 'User_123.test'])('should accept username %s', (username) => {
      fillForm({ username });
      expect(authServiceMock.isUsernameAvailable).toHaveBeenCalledExactlyOnceWith(username);
      expect(element('#username-status').textContent).toContain("Ce nom d'utilisateur est disponible.");
      expect(element('#username').getAttribute('aria-invalid')).toBe('false');
      submitForm();
      expect(authServiceMock.signUp).toHaveBeenCalledWith(validForm.name, username, validForm.email, validForm.password);
    });

    it('should block submission while checking username availability', () => {
      fillForm();
      authServiceMock.isUsernameAvailable.mockClear();
      const response = new Subject<{ available: boolean }>();
      authServiceMock.isUsernameAvailable.mockReturnValue(response);
      fillInput('#username', 'newuser');
      const button = element<HTMLButtonElement>('button[type="submit"]');
      expect(button.disabled).toBe(true);
      expect(element('#username-status').textContent).toContain('Vérification de la disponibilité...');
      submitForm();
      expect(authServiceMock.signUp).not.toHaveBeenCalled();
      finishUsernameCheck();
      expect(authServiceMock.isUsernameAvailable).toHaveBeenCalledExactlyOnceWith('newuser');
      expect(button.disabled).toBe(true);
      response.next({ available: true });
      response.complete();
      fixture.detectChanges();
      expect(button.disabled).toBe(false);
      submitForm();
      expect(authServiceMock.signUp).toHaveBeenCalledOnce();
    });

    it('should reject an unavailable username', () => {
      authServiceMock.isUsernameAvailable.mockReturnValue(of({ available: false }));
      fillForm();
      expect(element('#username-status').textContent).toContain("Ce nom d'utilisateur est déjà utilisé.");
      expect(element('#username').getAttribute('aria-invalid')).toBe('true');
      submitForm();
      expect(authServiceMock.signUp).not.toHaveBeenCalled();
    });

    it('should block submission if availability cannot be checked', () => {
      authServiceMock.isUsernameAvailable.mockReturnValue(throwError(() => new Error('Network error')));
      fillForm();
      expect(element('#username-status').textContent).toContain('Impossible de vérifier la disponibilité.');
      submitForm();
      expect(authServiceMock.signUp).not.toHaveBeenCalled();
    });

    it('should recover after entering an available username', () => {
      authServiceMock.isUsernameAvailable.mockReturnValue(of({ available: false }));
      fillForm();
      authServiceMock.isUsernameAvailable.mockReturnValue(of({ available: true }));
      fillInput('#username', 'newuser');
      finishUsernameCheck();
      expect(element('#username-status').textContent).toContain("Ce nom d'utilisateur est disponible.");
      submitForm();
      expect(authServiceMock.signUp).toHaveBeenCalledOnce();
    });

    it('should only check the latest username during rapid typing', () => {
      fillInput('#username', 'firstuser');
      vi.advanceTimersByTime(200);
      fillInput('#username', 'seconduser');
      finishUsernameCheck();
      expect(authServiceMock.isUsernameAvailable).toHaveBeenCalledExactlyOnceWith('seconduser');
    });
  });

  describe('Password strength', () => {
    it('should not display a strength indicator initially', () => {
      expect(element('#password-status').textContent).not.toContain('Robustesse');
    });

    it('should not display a strength indicator below eight characters', () => {
      fillInput('#password', '1234567');
      expect(element('#password-status').textContent).toContain('8 caractères minimum.');
      expect(element('#password-status').textContent).not.toContain('Robustesse');
    });

    it('should display a weak password without blocking registration', () => {
      fillForm({ password: '12345678' });
      expect(element('#password-status').textContent).toContain('Robustesse : Faible');
      submitForm();
      expect(authServiceMock.signUp).toHaveBeenCalledOnce();
    });

    it('should update the strength indicator when the password changes', () => {
      fillInput('#password', '12345678');
      expect(element('#password-status').textContent).toContain('Faible');
      fillInput('#password', 'Riviere-Lanterne-Citron-47');
      expect(element('#password-status').textContent).toMatch(/Robustesse : (Bon|Fort)/);
    });

    it('should remove the strength indicator when the password is cleared', () => {
      fillInput('#password', '12345678');
      fillInput('#password', '');
      expect(element('#password-status').textContent).not.toContain('Robustesse');
      expect(element('#password-status').textContent).toContain('Le mot de passe est obligatoire.');
    });

    it('should no longer require a confirmation field', () => {
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('#confirm-password')).toBeNull();
    });
  });

  describe('Email validation', () => {
    it.each([
      'invalid-email',
      'test@',
      '@example.com',
      'test example@example.com',
    ])('should reject the invalid email %s', (email) => {
      fillForm({ email });
      submitForm();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        'Saisissez une adresse email valide.',
      );

      expect(
        element('#email').getAttribute('aria-invalid'),
      ).toBe('true');
    });

    it.each([
      'test@example.com',
      'test.user@example.com',
      'test+account@example.com',
    ])('should accept the valid email %s', (email) => {
      fillForm({ email });
      submitForm();

      expect(authServiceMock.signUp).toHaveBeenCalledWith(
        validForm.name,
        validForm.username,
        email,
        validForm.password,
      );
    });

    it('should remove the error after correcting an invalid email', () => {
      fillForm({ email: 'invalid-email' });

      expect(pageText()).toContain(
        'Saisissez une adresse email valide.',
      );

      fillInput('#email', 'test@example.com');

      expect(pageText()).not.toContain(
        'Saisissez une adresse email valide.',
      );

      expect(
        element('#email').getAttribute('aria-invalid'),
      ).toBe('false');
    });
  });

  describe('Password validation', () => {
    it.each([
      'a',
      '123456',
      '1234567',
    ])('should reject a password shorter than eight characters: %s', (
      password,
    ) => {
      fillForm({
        password,
      });

      submitForm();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        '8 caractères minimum.',
      );
    });

    it('should accept a password containing exactly eight characters', () => {
      fillForm({
        password: '12345678',
      });

      submitForm();

      expect(authServiceMock.signUp).toHaveBeenCalledWith(
        validForm.name,
        validForm.username,
        validForm.email,
        '12345678',
      );
    });

    it('should accept a password longer than eight characters', () => {
      fillForm({
        password: 'longpassword123',
      });

      submitForm();

      expect(authServiceMock.signUp).toHaveBeenCalledWith(
        validForm.name,
        validForm.username,
        validForm.email,
        'longpassword123',
      );
    });

    it('should preserve spaces in passwords', () => {
      fillForm({
        password: ' password123 ',
      });

      submitForm();

      expect(authServiceMock.signUp).toHaveBeenCalledWith(
        validForm.name,
        validForm.username,
        validForm.email,
        ' password123 ',
      );
    });

  });

  describe('Password visibility', () => {
    it('should initially hide the password', () => {
      expect(
        element<HTMLInputElement>('#password').type,
      ).toBe('password');

    });

    it.each([
      'password',
    ])('should toggle visibility for %s', (id) => {
      const button = element<HTMLButtonElement>(
        `button[aria-controls="${id}"]`,
      );

      button.click();
      fixture.detectChanges();

      expect(
        element<HTMLInputElement>(`#${id}`).type,
      ).toBe('text');

      button.click();
      fixture.detectChanges();

      expect(
        element<HTMLInputElement>(`#${id}`).type,
      ).toBe('password');
    });

    it('should preserve the password value when toggling visibility', () => {
      fillForm();

      element<HTMLButtonElement>(
        'button[aria-controls="password"]',
      ).click();

      fixture.detectChanges();

      expect(
        element<HTMLInputElement>('#password').value,
      ).toBe(validForm.password);

    });

    it('should not submit the form when toggling visibility', () => {
      fillForm();

      element<HTMLButtonElement>(
        'button[aria-controls="password"]',
      ).click();

      fixture.detectChanges();

      expect(authServiceMock.signUp).not.toHaveBeenCalled();
    });
  });

  describe('Submission', () => {
    it('should submit all required user fields', () => {
      fillForm();
      submitForm();

      expect(authServiceMock.signUp).toHaveBeenCalledExactlyOnceWith(
        validForm.name,
        validForm.username,
        validForm.email,
        validForm.password,
      );
    });

    it('should submit display name and username separately', () => {
      fillForm({
        name: 'My Display Name',
        username: 'unique_identifier',
      });

      submitForm();

      expect(authServiceMock.signUp).toHaveBeenCalledWith(
        'My Display Name',
        'unique_identifier',
        validForm.email,
        validForm.password,
      );
    });

    it('should navigate to the home page when a session is returned', () => {
      fillForm();
      submitForm();

      expect(navigateByUrl).toHaveBeenCalledWith('/');
    });

    it('should navigate to login when no session is returned', () => {
      authServiceMock.signUp.mockReturnValue(of(null));

      fillForm();
      submitForm();

      expect(navigateByUrl).toHaveBeenCalledWith('/login');
    });

    it('should display a loading state during sign-up', () => {
      const response = new Subject<typeof mockSession>();

      authServiceMock.signUp.mockReturnValue(response);

      fillForm();
      submitForm();

      const button = element<HTMLButtonElement>(
        'button[type="submit"]',
      );

      expect(button.disabled).toBe(true);
      expect(button.textContent).toContain('Inscription...');

      response.next(mockSession);
      response.complete();

      fixture.detectChanges();

      expect(button.disabled).toBe(false);
      expect(button.textContent).toContain("S'inscrire");
    });

    it('should prevent multiple simultaneous submissions', () => {
      const response = new Subject<typeof mockSession>();

      authServiceMock.signUp.mockReturnValue(response);

      fillForm();

      submitForm();
      submitForm();
      submitForm();

      expect(authServiceMock.signUp).toHaveBeenCalledTimes(1);

      response.next(mockSession);
      response.complete();
    });
  });

  describe('Error handling', () => {
    it('should display an error when the email already exists', () => {
      authServiceMock.signUp.mockReturnValue(
        throwError(() => ({
          status: 422,
          error: {
            code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
          },
        })),
      );

      fillForm();
      submitForm();

      expect(pageText()).toContain(
        'Un compte existe déjà avec cette adresse email.',
      );

      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('should display an error when the username already exists', () => {
      authServiceMock.signUp.mockReturnValue(
        throwError(() => ({
          status: 422,
          error: {
            code: 'USERNAME_IS_ALREADY_TAKEN',
          },
        })),
      );

      fillForm();
      submitForm();

      expect(pageText()).toContain(
        "Ce nom d'utilisateur est déjà utilisé.",
      );

      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it.each([
      { code: 'INVALID_ORIGIN', status: 403, message: 'Une erreur de configuration empêche cette opération.' },
      { code: 'INTERNAL_SERVER_ERROR', status: 500, message: 'Une erreur serveur est survenue. Veuillez réessayer plus tard.' },
      { code: 'VALIDATION_ERROR', status: 400, message: 'Certaines informations saisies sont invalides.' },
      { code: 'UNKNOWN_ERROR', status: 400, message: 'Impossible de créer le compte. Vérifiez les informations saisies.' },
    ])('should display the appropriate error for $code', ({ code, status, message }) => {
      authServiceMock.signUp.mockReturnValue(
        throwError(() => ({ status, error: { code } })),
      );
      fillForm();
      submitForm();
      expect(element('[role="alert"]').textContent).toContain(message);
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it.each([
      { status: 0, message: 'Le serveur est actuellement inaccessible.' },
      { status: 429, message: 'Trop de tentatives. Veuillez réessayer ultérieurement.' },
      { status: 500, message: 'Une erreur serveur est survenue. Veuillez réessayer plus tard.' },
      { status: 400, message: 'Impossible de créer le compte. Vérifiez les informations saisies.' },
    ])('should handle HTTP status $status without an error code', ({ status, message }) => {
      authServiceMock.signUp.mockReturnValue(throwError(() => ({ status })));
      fillForm();
      submitForm();
      expect(element('[role="alert"]').textContent).toContain(message);
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('should re-enable the submit button after an error', () => {
      authServiceMock.signUp.mockReturnValue(
        throwError(() => ({
          error: {
            code: 'USERNAME_IS_ALREADY_TAKEN',
          },
        })),
      );

      fillForm();
      submitForm();

      expect(
        element<HTMLButtonElement>('button[type="submit"]').disabled,
      ).toBe(false);
    });

    it('should preserve the form values after an error', () => {
      authServiceMock.signUp.mockReturnValue(
        throwError(() => ({
          error: {
            code: 'USERNAME_IS_ALREADY_TAKEN',
          },
        })),
      );

      fillForm();
      submitForm();

      expect(
        element<HTMLInputElement>('#name').value,
      ).toBe(validForm.name);

      expect(
        element<HTMLInputElement>('#username').value,
      ).toBe(validForm.username);

      expect(
        element<HTMLInputElement>('#email').value,
      ).toBe(validForm.email);

      expect(
        element<HTMLInputElement>('#password').value,
      ).toBe(validForm.password);
    });

    it('should clear the previous error when retrying', () => {
      authServiceMock.signUp.mockReturnValue(
        throwError(() => ({
          error: {
            code: 'USERNAME_IS_ALREADY_TAKEN',
          },
        })),
      );

      fillForm();
      submitForm();

      expect(pageText()).toContain(
        "Ce nom d'utilisateur est déjà utilisé.",
      );

      authServiceMock.signUp.mockReturnValue(of(mockSession));

      fillInput('#username', 'newusername');
      finishUsernameCheck();

      submitForm();

      expect(pageText()).not.toContain(
        "Ce nom d'utilisateur est déjà utilisé.",
      );

      expect(navigateByUrl).toHaveBeenCalledWith('/');
      expect(authServiceMock.signUp).toHaveBeenCalledTimes(2);
    });
  });
});