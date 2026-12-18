import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal, type WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { provideTaiga, tuiAssetsPathProvider } from '@taiga-ui/core';
import { of, Subject, throwError, type Observable } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthSession } from '../../core/auth/auth.model';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../shared/services/theme.service';
import { HeaderComponent } from './header.component';

function createSession(id = 'session-1'): AuthSession {
  return {
    user: {
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      emailVerified: true,
      image: null,
      role: 'user',
    },
    session: {
      id,
      userId: 'user-1',
      expiresAt: '2027-01-01T12:00:00.000Z',
    },
  };
}

function createError(status: number): HttpErrorResponse {
  return new HttpErrorResponse({ status, statusText: 'Request failed' });
}

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let session: WritableSignal<AuthSession | null>;
  let router: Router;

  const signOut = vi.fn<() => Observable<null>>();

  beforeEach(async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    }));
    session = signal<AuthSession | null>(createSession());
    signOut.mockReset();
    signOut.mockImplementation(() => {
      session.set(null);
      return of(null);
    });

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTaiga(),
        tuiAssetsPathProvider('assets/taiga-ui/icons'),
        {
          provide: AuthService,
          useValue: { session, signOut },
        },
        {
          provide: ThemeService,
          useValue: { darkMode: signal(false) },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function findLogoutButton(): HTMLButtonElement | undefined {
    return Array.from(root().querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim().startsWith('Déconnexion'));
  }

  function logoutButton(): HTMLButtonElement {
    const button = findLogoutButton();

    if (!button) {
      throw new Error('Logout button not found');
    }

    return button;
  }

  function clickLogout(): void {
    logoutButton().click();
    fixture.detectChanges();
  }

  function alert(): HTMLElement | null {
    return root().querySelector('[role="alert"]');
  }

  function expectLoginRedirect(): void {
    expect(router.navigateByUrl).toHaveBeenCalledExactlyOnceWith(
      '/login',
      { replaceUrl: true },
    );
  }

  describe('Rendering', () => {
    it('should create the header', () => {
      expect(fixture.componentInstance).toBeTruthy();
    });

    it('should display the connected user name', () => {
      expect(root().textContent).toContain('Test User');
    });

    it('should display an enabled logout button when authenticated', () => {
      expect(logoutButton().disabled).toBe(false);
      expect(logoutButton().textContent?.trim()).toBe('Déconnexion');
    });

    it('should not display an error initially', () => {
      expect(alert()).toBeNull();
    });

    it('should display login and registration links when unauthenticated', () => {
      session.set(null);
      fixture.detectChanges();

      expect(findLogoutButton()).toBeUndefined();
      expect(root().querySelector('a[href="/login"]')).not.toBeNull();
      expect(root().querySelector('a[href="/register"]')).not.toBeNull();
      expect(root().textContent).not.toContain('Test User');
      expect(signOut).not.toHaveBeenCalled();
    });

    it('should update the displayed name after the session changes', () => {
      const updated = createSession('session-2');

      session.set({
        ...updated,
        user: { ...updated.user, name: 'Another User' },
      });
      fixture.detectChanges();

      expect(root().textContent).toContain('Another User');
      expect(root().textContent).not.toContain('Test User');
    });
  });

  describe('Logout', () => {
    it('should call the authentication service when logging out', () => {
      clickLogout();

      expect(signOut).toHaveBeenCalledTimes(1);
    });

    it('should redirect to login after successful logout', () => {
      clickLogout();

      expectLoginRedirect();
    });

    it('should display guest links after the service clears the session', () => {
      clickLogout();

      expect(session()).toBeNull();
      expect(findLogoutButton()).toBeUndefined();
      expect(root().querySelector('a[href="/login"]')).not.toBeNull();
      expect(alert()).toBeNull();
    });

    it('should not redirect before logout is confirmed', () => {
      const pending = new Subject<null>();

      signOut.mockReturnValue(pending);

      clickLogout();

      expect(router.navigateByUrl).not.toHaveBeenCalled();

      session.set(null);
      pending.next(null);
      pending.complete();
      fixture.detectChanges();

      expectLoginRedirect();
    });

    it('should disable the button and display a loading state during logout', () => {
      const pending = new Subject<null>();

      signOut.mockReturnValue(pending);

      clickLogout();

      expect(logoutButton().disabled).toBe(true);
      expect(logoutButton().textContent?.trim()).toBe('Déconnexion...');
      expect(logoutButton().getAttribute('aria-busy')).toBe('true');

      pending.complete();
      fixture.detectChanges();

      expect(logoutButton().disabled).toBe(false);
      expect(logoutButton().getAttribute('aria-busy')).toBe('false');
    });

    it('should block multiple clicks while logout is pending', () => {
      const pending = new Subject<null>();

      signOut.mockReturnValue(pending);

      clickLogout();

      logoutButton().click();
      logoutButton().click();

      expect(signOut).toHaveBeenCalledTimes(1);

      pending.complete();
      fixture.detectChanges();
    });

    it('should defend against repeated handler calls during logout', () => {
      const pending = new Subject<null>();
      signOut.mockReturnValue(pending);

      const button = fixture.debugElement.queryAll(By.css('button'))
        .find((element) => element.nativeElement === logoutButton());

      if (!button) {
        throw new Error('Logout debug element not found');
      }

      button.triggerEventHandler('click');
      button.triggerEventHandler('click');
      button.triggerEventHandler('click');

      expect(signOut).toHaveBeenCalledTimes(1);

      pending.complete();
      fixture.detectChanges();
    });
  });

  describe('Logout errors', () => {
    it.each([
      { status: 0, message: 'Le serveur est actuellement inaccessible.' },
      { status: 404, message: 'Impossible de vous déconnecter. Veuillez réessayer.' },
      { status: 429, message: 'Trop de tentatives. Veuillez réessayer ultérieurement.' },
      { status: 503, message: 'Une erreur serveur est survenue. Veuillez réessayer plus tard.' },
    ])('should display an appropriate message for HTTP $status', ({ status, message }) => {
      signOut.mockReturnValue(throwError(() => createError(status)));

      clickLogout();

      expect(alert()?.textContent).toContain(message);
    });

    it('should not redirect when logout fails', () => {
      signOut.mockReturnValue(throwError(() => createError(500)));

      clickLogout();

      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should keep displaying the authenticated user when logout fails', () => {
      const originalSession = session();

      signOut.mockReturnValue(throwError(() => createError(500)));

      clickLogout();

      expect(session()).toBe(originalSession);
      expect(root().textContent).toContain('Test User');
      expect(findLogoutButton()).toBeDefined();
    });

    it('should restore the button after a pending logout fails', () => {
      const pending = new Subject<null>();
      signOut.mockReturnValue(pending);

      clickLogout();
      expect(logoutButton().disabled).toBe(true);

      pending.error(createError(503));
      fixture.detectChanges();

      expect(logoutButton().disabled).toBe(false);
      expect(logoutButton().textContent?.trim()).toBe('Déconnexion');
      expect(logoutButton().getAttribute('aria-busy')).toBe('false');
      expect(alert()).not.toBeNull();
    });

    it('should clear the previous error while retrying', () => {
      const retry = new Subject<null>();

      signOut.mockReturnValueOnce(throwError(() => createError(503)));
      signOut.mockReturnValueOnce(retry);

      clickLogout();
      expect(alert()).not.toBeNull();

      clickLogout();

      expect(alert()).toBeNull();
      expect(logoutButton().disabled).toBe(true);
      expect(signOut).toHaveBeenCalledTimes(2);

      retry.complete();
      fixture.detectChanges();
    });

    it('should display the new error when a retry fails', () => {
      signOut.mockReturnValueOnce(throwError(() => createError(503)));
      signOut.mockReturnValueOnce(throwError(() => createError(0)));

      clickLogout();
      clickLogout();

      expect(alert()?.textContent).toContain('Le serveur est actuellement inaccessible.');
      expect(signOut).toHaveBeenCalledTimes(2);
      expect(logoutButton().disabled).toBe(false);
    });

    it('should allow a successful retry after an error', () => {
      signOut.mockReturnValueOnce(throwError(() => createError(503)));

      clickLogout();
      expect(alert()).not.toBeNull();

      clickLogout();

      expect(signOut).toHaveBeenCalledTimes(2);
      expect(session()).toBeNull();
      expect(alert()).toBeNull();
      expectLoginRedirect();
    });

    it('should hide previous logout errors when the session disappears', () => {
      signOut.mockReturnValue(throwError(() => createError(503)));

      clickLogout();
      expect(alert()).not.toBeNull();

      session.set(null);
      fixture.detectChanges();

      expect(alert()).toBeNull();
      expect(findLogoutButton()).toBeUndefined();
    });

    it('should not display an old error for a newly established session', () => {
      signOut.mockReturnValue(throwError(() => createError(503)));

      clickLogout();
      expect(alert()).not.toBeNull();

      session.set(createSession('session-2'));
      fixture.detectChanges();

      expect(alert()).toBeNull();
      expect(logoutButton().disabled).toBe(false);
    });

    it('should ignore a late logout error associated with an older session', () => {
      const pending = new Subject<null>();
      signOut.mockReturnValue(pending);

      clickLogout();

      session.set(createSession('session-2'));
      fixture.detectChanges();

      pending.error(createError(503));
      fixture.detectChanges();

      expect(alert()).toBeNull();
      expect(logoutButton().disabled).toBe(false);
    });
  });

  describe('Cleanup', () => {
    it('should unsubscribe from pending logout when destroyed', () => {
      const pending = new Subject<null>();
      signOut.mockReturnValue(pending);

      clickLogout();

      expect(pending.observed).toBe(true);

      fixture.destroy();

      expect(pending.observed).toBe(false);
    });

    it('should not navigate after the component is destroyed', () => {
      const pending = new Subject<null>();
      signOut.mockReturnValue(pending);

      clickLogout();
      fixture.destroy();

      pending.next(null);
      pending.complete();

      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  });
});
