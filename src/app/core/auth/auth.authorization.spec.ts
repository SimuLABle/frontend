import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AuthSession } from './auth.model';
import { AuthService } from './auth.service';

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

describe('AuthService authorization', () => {
  let authService: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    authService = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  describe('isAuthenticated', () => {
    it('should initially return false', () => {
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('should return true when a user session exists', () => {
      authService.session.set(createSession('user'));

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should return true when an administrator session exists', () => {
      authService.session.set(createSession('admin'));

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should not require a role to consider a session present', () => {
      authService.session.set(createSession());

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should automatically update when the session is created', () => {
      expect(authService.isAuthenticated()).toBe(false);

      authService.session.set(createSession('user'));

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should automatically update when the session is cleared', () => {
      authService.session.set(createSession('user'));

      expect(authService.isAuthenticated()).toBe(true);

      authService.session.set(null);

      expect(authService.isAuthenticated()).toBe(false);
    });

    it('should remain true when switching authenticated users', () => {
      authService.session.set(createSession('user'));

      expect(authService.isAuthenticated()).toBe(true);

      authService.session.set(createSession('admin'));

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should support multiple authentication state changes', () => {
      expect(authService.isAuthenticated()).toBe(false);

      authService.session.set(createSession('user'));
      expect(authService.isAuthenticated()).toBe(true);

      authService.session.set(null);
      expect(authService.isAuthenticated()).toBe(false);

      authService.session.set(createSession('admin'));
      expect(authService.isAuthenticated()).toBe(true);
    });
  });

  describe('hasRole', () => {
    describe('Unauthenticated user', () => {
      it('should return false for the user role', () => {
        expect(authService.hasRole('user')).toBe(false);
      });

      it('should return false for the admin role', () => {
        expect(authService.hasRole('admin')).toBe(false);
      });

      it('should return false for multiple allowed roles', () => {
        expect(
          authService.hasRole('user', 'admin'),
        ).toBe(false);
      });

      it('should return false when no roles are specified', () => {
        expect(authService.hasRole()).toBe(false);
      });
    });

    describe('Regular user', () => {
      beforeEach(() => {
        authService.session.set(createSession('user'));
      });

      it('should recognize the user role', () => {
        expect(authService.hasRole('user')).toBe(true);
      });

      it('should deny the admin role', () => {
        expect(authService.hasRole('admin')).toBe(false);
      });

      it('should match at least one of the allowed roles', () => {
        expect(
          authService.hasRole('admin', 'user'),
        ).toBe(true);
      });

      it('should return false for an empty list of roles', () => {
        expect(authService.hasRole()).toBe(false);
      });

      it('should handle duplicated allowed roles', () => {
        expect(
          authService.hasRole('user', 'user'),
        ).toBe(true);
      });
    });

    describe('Administrator', () => {
      beforeEach(() => {
        authService.session.set(createSession('admin'));
      });

      it('should recognize the admin role', () => {
        expect(authService.hasRole('admin')).toBe(true);
      });

      it('should not implicitly inherit the user role', () => {
        expect(authService.hasRole('user')).toBe(false);
      });

      it('should match at least one of the allowed roles', () => {
        expect(
          authService.hasRole('user', 'admin'),
        ).toBe(true);
      });

      it('should return false for an empty list of roles', () => {
        expect(authService.hasRole()).toBe(false);
      });

      it('should handle duplicated admin roles', () => {
        expect(
          authService.hasRole('admin', 'admin'),
        ).toBe(true);
      });
    });

    describe('Missing and unsupported roles', () => {
      it.each([
        undefined,
        null,
        '',
        'unknown',
        'ADMIN',
        'USER',
        ' admin ',
      ])('should reject role %s', (role) => {
        authService.session.set(createSession(role));

        expect(authService.hasRole('user')).toBe(false);
        expect(authService.hasRole('admin')).toBe(false);
        expect(
          authService.hasRole('user', 'admin'),
        ).toBe(false);
      });
    });

    describe('Role changes', () => {
      it('should recognize a newly assigned role', () => {
        authService.session.set(createSession('user'));

        expect(authService.hasRole('admin')).toBe(false);

        authService.session.set(createSession('admin'));

        expect(authService.hasRole('admin')).toBe(true);
      });

      it('should stop recognizing a removed role', () => {
        authService.session.set(createSession('admin'));

        expect(authService.hasRole('admin')).toBe(true);

        authService.session.set(createSession('user'));

        expect(authService.hasRole('admin')).toBe(false);
      });

      it('should clear role access after logout', () => {
        authService.session.set(createSession('admin'));

        expect(authService.hasRole('admin')).toBe(true);

        authService.session.set(null);

        expect(authService.hasRole('admin')).toBe(false);
        expect(authService.hasRole('user')).toBe(false);
      });

      it('should not retain roles from a previous session', () => {
        authService.session.set(createSession('admin'));

        authService.session.set(null);
        authService.session.set(createSession('user'));

        expect(authService.hasRole('user')).toBe(true);
        expect(authService.hasRole('admin')).toBe(false);
      });

      it('should support repeated role changes', () => {
        authService.session.set(createSession('user'));
        expect(authService.hasRole('user')).toBe(true);

        authService.session.set(createSession('admin'));
        expect(authService.hasRole('admin')).toBe(true);
        expect(authService.hasRole('user')).toBe(false);

        authService.session.set(createSession('user'));
        expect(authService.hasRole('user')).toBe(true);
        expect(authService.hasRole('admin')).toBe(false);
      });
    });
  });

  describe('HTTP requests', () => {
    it('should not make HTTP requests to check authentication', () => {
      authService.isAuthenticated();

      authService.session.set(createSession('user'));

      authService.isAuthenticated();

      httpTesting.expectNone(() => true);
    });

    it('should not make HTTP requests to check roles', () => {
      authService.hasRole('admin');

      authService.session.set(createSession('admin'));

      authService.hasRole('admin');
      authService.hasRole('user');
      authService.hasRole('admin', 'user');

      httpTesting.expectNone(() => true);
    });
  });
});