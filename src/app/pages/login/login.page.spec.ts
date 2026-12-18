import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../core/auth/auth.service';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  const authServiceMock = {
    signIn: vi.fn(),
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
    authServiceMock.signIn.mockReset();

    authServiceMock.signIn.mockReturnValue(of(mockSession));

    await TestBed.configureTestingModule({
      imports: [LoginPage],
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

    fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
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
    identifier = 'test@example.com',
    password = 'password123',
  ): void {
    fillInput('#identifier', identifier);
    fillInput('#password', password);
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

    it('should display the login title', () => {
      expect(element('h1').textContent?.trim()).toBe('Connexion');
    });

    it('should display empty fields initially', () => {
      expect(element<HTMLInputElement>('#identifier').value).toBe('');
      expect(element<HTMLInputElement>('#password').value).toBe('');
    });

    it('should not display validation errors initially', () => {
      expect(pageText()).not.toContain(
        "Veuillez renseigner votre email ou nom d'utilisateur.",
      );

      expect(pageText()).not.toContain(
        'Le mot de passe est obligatoire.',
      );
    });

    it('should provide a link to the registration page', () => {
      const link = element<HTMLAnchorElement>(
        'a[href="/register"]',
      );

      expect(link.textContent).toContain("S'inscrire");
    });

    it('should configure password manager autocomplete', () => {
      expect(
        element('#identifier').getAttribute('autocomplete'),
      ).toBe('username');

      expect(
        element('#password').getAttribute('autocomplete'),
      ).toBe('current-password');
    });
  });

  describe('Validation', () => {
    it('should reject an empty form', () => {
      submitForm();

      expect(authServiceMock.signIn).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        "Veuillez renseigner votre email ou nom d'utilisateur.",
      );

      expect(pageText()).toContain(
        'Le mot de passe est obligatoire.',
      );
    });

    it('should require an identifier', () => {
      fillForm('', 'password123');
      submitForm();

      expect(authServiceMock.signIn).not.toHaveBeenCalled();

      expect(
        element('#identifier').getAttribute('aria-invalid'),
      ).toBe('true');
    });

    it('should reject a whitespace-only identifier', () => {
      fillForm('   ', 'password123');
      submitForm();

      expect(authServiceMock.signIn).not.toHaveBeenCalled();

      expect(pageText()).toContain(
        "Veuillez renseigner votre email ou nom d'utilisateur.",
      );
    });

    it('should require a password', () => {
      fillForm('testuser', '');
      submitForm();

      expect(authServiceMock.signIn).not.toHaveBeenCalled();

      expect(
        element('#password').getAttribute('aria-invalid'),
      ).toBe('true');
    });

    it('should not enforce the registration password length', () => {
      fillForm('testuser', 'short');
      submitForm();

      expect(authServiceMock.signIn).toHaveBeenCalledWith(
        'testuser',
        'short',
      );
    });

    it('should remove the required error after correcting the identifier', () => {
      submitForm();

      fillInput('#identifier', 'testuser');

      expect(
        element('#identifier').getAttribute('aria-invalid'),
      ).toBe('false');

      expect(pageText()).not.toContain(
        "Veuillez renseigner votre email ou nom d'utilisateur.",
      );
    });
  });

  describe('Password visibility', () => {
    it('should hide the password initially', () => {
      expect(
        element<HTMLInputElement>('#password').type,
      ).toBe('password');
    });

    it('should toggle password visibility', () => {
      const button = element<HTMLButtonElement>(
        'button[aria-controls="password"]',
      );

      button.click();
      fixture.detectChanges();

      expect(
        element<HTMLInputElement>('#password').type,
      ).toBe('text');

      expect(button.getAttribute('aria-label')).toBe(
        'Masquer le mot de passe',
      );

      button.click();
      fixture.detectChanges();

      expect(
        element<HTMLInputElement>('#password').type,
      ).toBe('password');

      expect(button.getAttribute('aria-label')).toBe(
        'Afficher le mot de passe',
      );
    });

    it('should preserve the password when toggling visibility', () => {
      fillInput('#password', 'password123');

      element<HTMLButtonElement>(
        'button[aria-controls="password"]',
      ).click();

      fixture.detectChanges();

      expect(
        element<HTMLInputElement>('#password').value,
      ).toBe('password123');
    });

    it('should not submit the form when toggling visibility', () => {
      fillForm();

      element<HTMLButtonElement>(
        'button[aria-controls="password"]',
      ).click();

      fixture.detectChanges();

      expect(authServiceMock.signIn).not.toHaveBeenCalled();
    });
  });

  describe('Submission', () => {
    it.each([
      'test@example.com',
      'testuser',
    ])('should sign in with %s', (identifier) => {
      fillForm(identifier);
      submitForm();

      expect(authServiceMock.signIn).toHaveBeenCalledExactlyOnceWith(
        identifier,
        'password123',
      );
    });

    it('should trim the identifier before signing in', () => {
      fillForm('  testuser  ');
      submitForm();

      expect(authServiceMock.signIn).toHaveBeenCalledWith(
        'testuser',
        'password123',
      );
    });

    it('should preserve spaces in the password', () => {
      fillForm('testuser', ' password123 ');
      submitForm();

      expect(authServiceMock.signIn).toHaveBeenCalledWith(
        'testuser',
        ' password123 ',
      );
    });

    it('should navigate to the home page after successful sign-in', () => {
      fillForm();
      submitForm();

      expect(navigateByUrl).toHaveBeenCalledWith('/');
    });

    it('should display an error when no session is returned', () => {
      authServiceMock.signIn.mockReturnValue(of(null));

      fillForm();
      submitForm();

      expect(pageText()).toContain(
        'Impossible de récupérer votre session.',
      );

      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('should display a loading state during sign-in', () => {
      const response = new Subject<typeof mockSession>();

      authServiceMock.signIn.mockReturnValue(response);

      fillForm();
      submitForm();

      const button = element<HTMLButtonElement>(
        'button[type="submit"]',
      );

      expect(button.disabled).toBe(true);
      expect(button.textContent).toContain('Connexion...');

      response.next(mockSession);
      response.complete();

      fixture.detectChanges();

      expect(button.disabled).toBe(false);
      expect(button.textContent).toContain('Se connecter');
    });

    it('should prevent multiple simultaneous submissions', () => {
      const response = new Subject<typeof mockSession>();

      authServiceMock.signIn.mockReturnValue(response);

      fillForm();

      submitForm();
      submitForm();
      submitForm();

      expect(authServiceMock.signIn).toHaveBeenCalledTimes(1);

      response.next(mockSession);
      response.complete();
    });
  });

  describe('Error handling', () => {
    it('should display an invalid credentials error', () => {
      authServiceMock.signIn.mockReturnValue(
        throwError(() => ({ status: 401 })),
      );

      fillForm();
      submitForm();

      expect(pageText()).toContain(
        'Identifiant ou mot de passe incorrect.',
      );

      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it.each([
      { status: 0, message: 'Le serveur est actuellement inaccessible.' },
      { status: 403, message: 'Impossible de se connecter. Veuillez réessayer.' },
      { status: 429, message: 'Trop de tentatives. Veuillez réessayer ultérieurement.' },
      { status: 500, message: 'Une erreur serveur est survenue. Veuillez réessayer plus tard.' },
    ])('should display the appropriate error for HTTP status $status', ({
      status,
      message,
    }) => {
      authServiceMock.signIn.mockReturnValue(
        throwError(() => ({ status })),
      );

      fillForm();
      submitForm();

      expect(pageText()).toContain(message);
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('should re-enable the submit button after an error', () => {
      authServiceMock.signIn.mockReturnValue(
        throwError(() => ({ status: 401 })),
      );

      fillForm();
      submitForm();

      expect(
        element<HTMLButtonElement>('button[type="submit"]').disabled,
      ).toBe(false);
    });

    it('should clear the previous error when retrying', () => {
      authServiceMock.signIn.mockReturnValue(
        throwError(() => ({ status: 401 })),
      );

      fillForm();
      submitForm();

      expect(pageText()).toContain(
        'Identifiant ou mot de passe incorrect.',
      );

      authServiceMock.signIn.mockReturnValue(of(mockSession));

      submitForm();

      expect(pageText()).not.toContain(
        'Identifiant ou mot de passe incorrect.',
      );

      expect(navigateByUrl).toHaveBeenCalledWith('/');
      expect(authServiceMock.signIn).toHaveBeenCalledTimes(2);
    });
  });
});