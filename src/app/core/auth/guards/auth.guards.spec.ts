import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  CanActivateFn,
  provideRouter,
  Router,
  UrlTree,
} from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { roleGuard } from './role.guard';
import { AuthService } from '../auth.service';
import { AuthSession } from '../auth.model';

function createSession(role?: string | null): AuthSession {
  return {
    user: {
      id: 'user-id',
      name: 'Test User',
      email: 'test@example.com',
      emailVerified: true,
      image: null,
      ...(role !== undefined ? { role } : {}),
    },
    session: {
      id: 'session-id',
      userId: 'user-id',
      expiresAt: '2099-12-31T23:59:59.000Z',
    },
  };
}

describe('Authentication guards', () => {
  let authService: AuthService;
  let router: Router;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  function executeGuard(guard: CanActivateFn) {
    return TestBed.runInInjectionContext(() =>
      guard(
        router.routerState.snapshot.root,
        router.routerState.snapshot,
      ),
    );
  }

  function expectRedirect(
    result: ReturnType<CanActivateFn>,
    expectedUrl: string,
  ): void {
    expect(result).toBeInstanceOf(UrlTree);

    if (result instanceof UrlTree) {
      expect(router.serializeUrl(result)).toBe(expectedUrl);
    }
  }

  describe('authGuard', () => {
    it('should redirect an unauthenticated user to login', () => {
      expectRedirect(executeGuard(authGuard), '/login');
    });

    it('should allow an authenticated user', () => {
      authService.session.set(createSession('user'));

      expect(executeGuard(authGuard)).toBe(true);
    });

    it('should allow an authenticated administrator', () => {
      authService.session.set(createSession('admin'));

      expect(executeGuard(authGuard)).toBe(true);
    });

    it('should allow an authenticated user without a role', () => {
      authService.session.set(createSession());

      expect(executeGuard(authGuard)).toBe(true);
    });

    it('should deny access after logout', () => {
      authService.session.set(createSession('user'));

      expect(executeGuard(authGuard)).toBe(true);

      authService.session.set(null);

      expectRedirect(executeGuard(authGuard), '/login');
    });

    it('should allow access after login', () => {
      expectRedirect(executeGuard(authGuard), '/login');

      authService.session.set(createSession('user'));

      expect(executeGuard(authGuard)).toBe(true);
    });
  });

  describe('guestGuard', () => {
    it('should allow an unauthenticated user', () => {
      expect(executeGuard(guestGuard)).toBe(true);
    });

    it('should redirect an authenticated user to home', () => {
      authService.session.set(createSession('user'));

      expectRedirect(executeGuard(guestGuard), '/');
    });

    it('should redirect an authenticated administrator to home', () => {
      authService.session.set(createSession('admin'));

      expectRedirect(executeGuard(guestGuard), '/');
    });

    it('should redirect an authenticated user without a role', () => {
      authService.session.set(createSession());

      expectRedirect(executeGuard(guestGuard), '/');
    });

    it('should allow access after logout', () => {
      authService.session.set(createSession('user'));

      expectRedirect(executeGuard(guestGuard), '/');

      authService.session.set(null);

      expect(executeGuard(guestGuard)).toBe(true);
    });

    it('should deny access after login', () => {
      expect(executeGuard(guestGuard)).toBe(true);

      authService.session.set(createSession('user'));

      expectRedirect(executeGuard(guestGuard), '/');
    });
  });

  describe('roleGuard', () => {
    describe('Authentication', () => {
      it('should redirect an unauthenticated user to login', () => {
        expectRedirect(
          executeGuard(roleGuard('admin')),
          '/login',
        );
      });

      it('should require authentication even when multiple roles are allowed', () => {
        expectRedirect(
          executeGuard(roleGuard('user', 'admin')),
          '/login',
        );
      });

      it('should redirect to login when unauthenticated and no roles are provided', () => {
        expectRedirect(executeGuard(roleGuard()), '/login');
      });
    });

    describe('Single role', () => {
      it('should allow an administrator to access an admin route', () => {
        authService.session.set(createSession('admin'));

        expect(executeGuard(roleGuard('admin'))).toBe(true);
      });

      it('should deny a regular user access to an admin route', () => {
        authService.session.set(createSession('user'));

        expectRedirect(executeGuard(roleGuard('admin')), '/');
      });

      it('should allow a regular user to access a user route', () => {
        authService.session.set(createSession('user'));

        expect(executeGuard(roleGuard('user'))).toBe(true);
      });

      it('should not implicitly grant administrators the user role', () => {
        authService.session.set(createSession('admin'));

        expectRedirect(executeGuard(roleGuard('user')), '/');
      });
    });

    describe('Multiple allowed roles', () => {
      it('should allow a regular user when user and admin are accepted', () => {
        authService.session.set(createSession('user'));

        expect(
          executeGuard(roleGuard('user', 'admin')),
        ).toBe(true);
      });

      it('should allow an administrator when user and admin are accepted', () => {
        authService.session.set(createSession('admin'));

        expect(
          executeGuard(roleGuard('user', 'admin')),
        ).toBe(true);
      });

      it('should deny an unsupported role', () => {
        authService.session.set(createSession('unknown'));

        expectRedirect(
          executeGuard(roleGuard('user', 'admin')),
          '/',
        );
      });

      it('should not depend on the order of allowed roles', () => {
        authService.session.set(createSession('admin'));

        expect(
          executeGuard(roleGuard('user', 'admin')),
        ).toBe(true);

        expect(
          executeGuard(roleGuard('admin', 'user')),
        ).toBe(true);
      });
    });

    describe('Missing or invalid roles', () => {
      it.each([
        undefined,
        null,
        '',
        'unknown',
        'ADMIN',
      ])('should deny access for role %s', (role) => {
        authService.session.set(createSession(role));

        expectRedirect(executeGuard(roleGuard('admin')), '/');
      });

      it('should deny access when no roles are specified', () => {
        authService.session.set(createSession('admin'));

        expectRedirect(executeGuard(roleGuard()), '/');
      });
    });

    describe('Session changes', () => {
      it('should evaluate the current role on each execution', () => {
        const guard = roleGuard('admin');

        authService.session.set(createSession('user'));

        expectRedirect(executeGuard(guard), '/');

        authService.session.set(createSession('admin'));

        expect(executeGuard(guard)).toBe(true);
      });

      it('should deny access after losing the required role', () => {
        const guard = roleGuard('admin');

        authService.session.set(createSession('admin'));

        expect(executeGuard(guard)).toBe(true);

        authService.session.set(createSession('user'));

        expectRedirect(executeGuard(guard), '/');
      });

      it('should redirect to login after logout', () => {
        const guard = roleGuard('admin');

        authService.session.set(createSession('admin'));

        expect(executeGuard(guard)).toBe(true);

        authService.session.set(null);

        expectRedirect(executeGuard(guard), '/login');
      });
    });
  });

  describe('HTTP requests', () => {
    it('should not make any HTTP request when unauthenticated', () => {
      executeGuard(authGuard);
      executeGuard(guestGuard);
      executeGuard(roleGuard('admin'));

      httpTesting.expectNone(() => true);
    });

    it('should not make any HTTP request when authenticated', () => {
      authService.session.set(createSession('admin'));

      executeGuard(authGuard);
      executeGuard(guestGuard);
      executeGuard(roleGuard('admin'));

      httpTesting.expectNone(() => true);
    });
  });
});