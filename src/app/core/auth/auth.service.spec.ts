import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from './auth.service';
import { AuthSessionChannel } from './session/auth-session-channel';

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;
  const notify = vi.fn();

  const apiUrl = '/api/auth';

  const mockSession = {
    user: {
      id: 'user-1',
      name: 'Test User',
      username: 'testuser',
      displayUsername: 'testuser',
      email: 'test@example.com',
      emailVerified: false,
    },
    session: {
      id: 'session-1',
      userId: 'user-1',
      token: 'test-token',
    },
  };

  beforeEach(() => {
    notify.mockReset();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthSessionChannel, useValue: { notify } },
      ],
    });

    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  function initializeSession(): void {
    service.getSession().subscribe();

    httpTesting
      .expectOne(`${apiUrl}/get-session`)
      .flush(mockSession);
  }

  describe('Initialization', () => {
    it('should create the service', () => {
      expect(service).toBeTruthy();
    });

    it('should initially have no session', () => {
      expect(service.session()).toBeNull();
    });
  });

  describe('Session', () => {
    it('should retrieve and store the session', () => {
      const next = vi.fn();

      service.getSession().subscribe(next);

      const request = httpTesting.expectOne(
        `${apiUrl}/get-session`,
      );

      expect(request.request.method).toBe('GET');
      expect(request.request.withCredentials).toBe(true);

      request.flush(mockSession);

      expect(next).toHaveBeenCalledWith(mockSession);
      expect(service.session()).toEqual(mockSession);
    });

    it('should return null when no session exists', () => {
      const next = vi.fn();

      service.getSession().subscribe(next);

      httpTesting
        .expectOne(`${apiUrl}/get-session`)
        .flush(null);

      expect(next).toHaveBeenCalledWith(null);
      expect(service.session()).toBeNull();
    });

    it('should clear an expired session', () => {
      initializeSession();

      expect(service.session()).toEqual(mockSession);

      service.getSession().subscribe();

      httpTesting
        .expectOne(`${apiUrl}/get-session`)
        .flush(null);

      expect(service.session()).toBeNull();
    });

    it('should propagate a session retrieval error', () => {
      const next = vi.fn();
      const error = vi.fn();

      service.getSession().subscribe({ next, error });

      httpTesting.expectOne(`${apiUrl}/get-session`).flush(
        { message: 'Internal server error' },
        {
          status: 500,
          statusText: 'Internal Server Error',
        },
      );

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ status: 500 }),
      );
      expect(service.session()).toBeNull();
    });
  });

  describe('Sign in', () => {
    it('should sign in with an email', () => {
      const next = vi.fn();

      service
        .signIn('test@example.com', 'password123')
        .subscribe(next);

      const request = httpTesting.expectOne(
        `${apiUrl}/sign-in/email`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.withCredentials).toBe(true);
      expect(request.request.body).toEqual({
        email: 'test@example.com',
        password: 'password123',
      });

      request.flush({});

      httpTesting
        .expectOne(`${apiUrl}/get-session`)
        .flush(mockSession);

      expect(next).toHaveBeenCalledWith(mockSession);
      expect(service.session()).toEqual(mockSession);
    });

    it('should sign in with a username', () => {
      const next = vi.fn();

      service
        .signIn('testuser', 'password123')
        .subscribe(next);

      const request = httpTesting.expectOne(
        `${apiUrl}/sign-in/username`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.withCredentials).toBe(true);
      expect(request.request.body).toEqual({
        username: 'testuser',
        password: 'password123',
      });

      request.flush({});

      httpTesting
        .expectOne(`${apiUrl}/get-session`)
        .flush(mockSession);

      expect(next).toHaveBeenCalledWith(mockSession);
      expect(service.session()).toEqual(mockSession);
    });

    it('should retrieve the session only after successful sign-in', () => {
      service
        .signIn('testuser', 'password123')
        .subscribe();

      const request = httpTesting.expectOne(
        `${apiUrl}/sign-in/username`,
      );

      httpTesting.expectNone(`${apiUrl}/get-session`);

      request.flush({});

      const sessionRequest = httpTesting.expectOne(
        `${apiUrl}/get-session`,
      );

      expect(sessionRequest.request.method).toBe('GET');
      expect(sessionRequest.request.withCredentials).toBe(true);

      sessionRequest.flush(mockSession);
    });

    it('should return null when no session is available after sign-in', () => {
      const next = vi.fn();

      service
        .signIn('testuser', 'password123')
        .subscribe(next);

      httpTesting
        .expectOne(`${apiUrl}/sign-in/username`)
        .flush({});

      httpTesting
        .expectOne(`${apiUrl}/get-session`)
        .flush(null);

      expect(next).toHaveBeenCalledWith(null);
      expect(service.session()).toBeNull();
    });

    it.each([
      {
        identifier: 'test@example.com',
        endpoint: 'email',
      },
      {
        identifier: 'testuser',
        endpoint: 'username',
      },
    ])('should propagate invalid $endpoint credentials', ({
      identifier,
      endpoint,
    }) => {
      const next = vi.fn();
      const error = vi.fn();

      service
        .signIn(identifier, 'wrongpassword')
        .subscribe({ next, error });

      httpTesting
        .expectOne(`${apiUrl}/sign-in/${endpoint}`)
        .flush(
          { message: 'Invalid credentials' },
          { status: 401, statusText: 'Unauthorized' },
        );

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ status: 401 }),
      );

      expect(service.session()).toBeNull();

      httpTesting.expectNone(`${apiUrl}/get-session`);
    });

    it('should propagate a network error during sign-in', () => {
      const next = vi.fn();
      const error = vi.fn();

      service
        .signIn('testuser', 'password123')
        .subscribe({ next, error });

      httpTesting
        .expectOne(`${apiUrl}/sign-in/username`)
        .error(new ProgressEvent('error'));

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ status: 0 }),
      );

      httpTesting.expectNone(`${apiUrl}/get-session`);
    });

    it('should propagate an error when session retrieval fails after sign-in', () => {
      const next = vi.fn();
      const error = vi.fn();

      service
        .signIn('testuser', 'password123')
        .subscribe({ next, error });

      httpTesting
        .expectOne(`${apiUrl}/sign-in/username`)
        .flush({});

      httpTesting.expectOne(`${apiUrl}/get-session`).flush(
        {},
        { status: 500, statusText: 'Internal Server Error' },
      );

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ status: 500 }),
      );

      expect(service.session()).toBeNull();
    });
  });

  describe('Sign up', () => {
    it('should sign up with all user fields', () => {
      const next = vi.fn();

      service
        .signUp(
          'Test User',
          'testuser',
          'test@example.com',
          'password123',
        )
        .subscribe(next);

      const request = httpTesting.expectOne(
        `${apiUrl}/sign-up/email`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.withCredentials).toBe(true);
      expect(request.request.body).toEqual({
        name: 'Test User',
        username: 'testuser',
        displayUsername: 'testuser',
        email: 'test@example.com',
        password: 'password123',
      });

      request.flush({});

      httpTesting
        .expectOne(`${apiUrl}/get-session`)
        .flush(mockSession);

      expect(next).toHaveBeenCalledWith(mockSession);
      expect(service.session()).toEqual(mockSession);
    });

    it('should support sign-up without an immediate session', () => {
      const next = vi.fn();

      service
        .signUp(
          'Test User',
          'testuser',
          'test@example.com',
          'password123',
        )
        .subscribe(next);

      httpTesting
        .expectOne(`${apiUrl}/sign-up/email`)
        .flush({});

      httpTesting
        .expectOne(`${apiUrl}/get-session`)
        .flush(null);

      expect(next).toHaveBeenCalledWith(null);
      expect(service.session()).toBeNull();
    });

    it.each([
      'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
      'USERNAME_IS_ALREADY_TAKEN',
      'INVALID_ORIGIN',
    ])('should propagate the %s sign-up error', (code) => {
      const next = vi.fn();
      const error = vi.fn();

      service
        .signUp(
          'Test User',
          'testuser',
          'test@example.com',
          'password123',
        )
        .subscribe({ next, error });

      httpTesting.expectOne(`${apiUrl}/sign-up/email`).flush(
        { code },
        {
          status: code === 'INVALID_ORIGIN' ? 403 : 422,
          statusText: code === 'INVALID_ORIGIN'
            ? 'Forbidden'
            : 'Unprocessable Entity',
        },
      );

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({
          error: { code },
        }),
      );

      expect(service.session()).toBeNull();

      httpTesting.expectNone(`${apiUrl}/get-session`);
    });
  });

  describe('isUsernameAvailable', () => {
    it('should send a POST request to check username availability', () => {
      service.isUsernameAvailable('testuser').subscribe();

      const request = httpTesting.expectOne(
        `${apiUrl}/is-username-available`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ username: 'testuser' });
      expect(request.request.withCredentials).toBe(true);

      request.flush({ available: true });
    });

    it.each([true, false])(
      'should return username availability: %s',
      (available) => {
        const next = vi.fn();

        service.isUsernameAvailable('testuser').subscribe(next);

        httpTesting
          .expectOne(`${apiUrl}/is-username-available`)
          .flush({ available });

        expect(next).toHaveBeenCalledWith({ available });
      },
    );

    it('should preserve username casing', () => {
      service.isUsernameAvailable('TestUser').subscribe();

      const request = httpTesting.expectOne(
        `${apiUrl}/is-username-available`,
      );

      expect(request.request.body).toEqual({ username: 'TestUser' });
      request.flush({ available: true });
    });

    it('should preserve valid special characters', () => {
      service.isUsernameAvailable('Test_User.123').subscribe();

      const request = httpTesting.expectOne(
        `${apiUrl}/is-username-available`,
      );

      expect(request.request.body).toEqual({ username: 'Test_User.123' });
      request.flush({ available: true });
    });

    it.each([400, 403, 429, 500, 503])(
      'should propagate HTTP status %s',
      (status) => {
        const next = vi.fn();
        const error = vi.fn();

        service.isUsernameAvailable('testuser').subscribe({ next, error });

        httpTesting.expectOne(`${apiUrl}/is-username-available`).flush(
          { code: 'TEST_ERROR' },
          { status, statusText: 'Error' },
        );

        expect(next).not.toHaveBeenCalled();
        expect(error).toHaveBeenCalledWith(
          expect.objectContaining({ status, error: { code: 'TEST_ERROR' } }),
        );
      },
    );

    it('should propagate network errors', () => {
      const next = vi.fn();
      const error = vi.fn();

      service.isUsernameAvailable('testuser').subscribe({ next, error });

      httpTesting
        .expectOne(`${apiUrl}/is-username-available`)
        .error(new ProgressEvent('error'));

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ status: 0 }),
      );
    });

    it('should not retrieve the session after checking availability', () => {
      service.isUsernameAvailable('testuser').subscribe();

      httpTesting
        .expectOne(`${apiUrl}/is-username-available`)
        .flush({ available: true });

      httpTesting.expectNone(`${apiUrl}/get-session`);
    });

    it('should not modify the current session', () => {
      initializeSession();
      const initialSession = service.session();
      expect(initialSession).toEqual(mockSession);

      service.isUsernameAvailable('testuser').subscribe();

      httpTesting
        .expectOne(`${apiUrl}/is-username-available`)
        .flush({ available: true });

      expect(service.session()).toBe(initialSession);
    });

    it('should cancel the HTTP request on unsubscribe', () => {
      const subscription = service.isUsernameAvailable('testuser').subscribe();

      const request = httpTesting.expectOne(
        `${apiUrl}/is-username-available`,
      );

      subscription.unsubscribe();

      expect(request.cancelled).toBe(true);
    });
  });

  describe('Sign out', () => {
    it('should clear the session after signing out', () => {
      initializeSession();

      expect(service.session()).toEqual(mockSession);

      const next = vi.fn();

      service.signOut().subscribe(next);

      const request = httpTesting.expectOne(
        `${apiUrl}/sign-out`,
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({});
      expect(request.request.withCredentials).toBe(true);

      expect(service.session()).toEqual(mockSession);
      httpTesting.expectNone(`${apiUrl}/get-session`);

      request.flush({});

      httpTesting.expectNone(`${apiUrl}/get-session`);

      expect(next).toHaveBeenCalledExactlyOnceWith(null);
      expect(service.session()).toBeNull();
    });

    it('should preserve the session when sign-out fails', () => {
      initializeSession();

      const next = vi.fn();
      const error = vi.fn();

      service.signOut().subscribe({ next, error });

      httpTesting.expectOne(`${apiUrl}/sign-out`).flush(
        { message: 'Sign-out failed' },
        { status: 500, statusText: 'Internal Server Error' },
      );

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ status: 500 }),
      );

      expect(service.session()).toEqual(mockSession);

      httpTesting.expectNone(`${apiUrl}/get-session`);
    });
  });

  describe('Cross-tab synchronization', () => {
    it.each([
      { identifier: 'test@example.com', endpoint: 'email' },
      { identifier: 'testuser', endpoint: 'username' },
    ])('should notify after successful sign-in with $endpoint', ({ identifier, endpoint }) => {
      service.signIn(identifier, 'password123').subscribe();

      expect(notify).not.toHaveBeenCalled();

      httpTesting.expectOne(`${apiUrl}/sign-in/${endpoint}`).flush({});

      expect(notify).not.toHaveBeenCalled();

      httpTesting.expectOne(`${apiUrl}/get-session`).flush(mockSession);

      expect(notify).toHaveBeenCalledExactlyOnceWith();
      expect(service.session()).toEqual(mockSession);
    });

    it('should not notify when sign-in returns no session', () => {
      service.signIn('testuser', 'password123').subscribe();

      httpTesting.expectOne(`${apiUrl}/sign-in/username`).flush({});
      httpTesting.expectOne(`${apiUrl}/get-session`).flush(null);

      expect(notify).not.toHaveBeenCalled();
    });

    it('should not notify when sign-in fails', () => {
      const error = vi.fn();

      service.signIn('testuser', 'wrongpassword').subscribe({ error });

      httpTesting.expectOne(`${apiUrl}/sign-in/username`).flush(
        {},
        { status: 401, statusText: 'Unauthorized' },
      );

      expect(error).toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
      httpTesting.expectNone(`${apiUrl}/get-session`);
    });

    it('should not notify when session retrieval fails after sign-in', () => {
      const error = vi.fn();

      service.signIn('testuser', 'password123').subscribe({ error });

      httpTesting.expectOne(`${apiUrl}/sign-in/username`).flush({});
      httpTesting.expectOne(`${apiUrl}/get-session`).flush(
        {},
        { status: 500, statusText: 'Internal Server Error' },
      );

      expect(error).toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
    });

    it('should notify after sign-up creates a session', () => {
      service.signUp('Test User', 'testuser', 'test@example.com', 'password123').subscribe();

      httpTesting.expectOne(`${apiUrl}/sign-up/email`).flush({});

      expect(notify).not.toHaveBeenCalled();

      httpTesting.expectOne(`${apiUrl}/get-session`).flush(mockSession);

      expect(notify).toHaveBeenCalledExactlyOnceWith();
    });

    it('should not notify after sign-up without a session', () => {
      service.signUp('Test User', 'testuser', 'test@example.com', 'password123').subscribe();

      httpTesting.expectOne(`${apiUrl}/sign-up/email`).flush({});
      httpTesting.expectOne(`${apiUrl}/get-session`).flush(null);

      expect(notify).not.toHaveBeenCalled();
    });

    it('should not notify when sign-up fails', () => {
      const error = vi.fn();

      service.signUp('Test User', 'testuser', 'test@example.com', 'password123')
        .subscribe({ error });

      httpTesting.expectOne(`${apiUrl}/sign-up/email`).flush(
        { code: 'USERNAME_IS_ALREADY_TAKEN' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );

      expect(error).toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
    });

    it('should not notify when session retrieval fails after sign-up', () => {
      const error = vi.fn();

      service.signUp('Test User', 'testuser', 'test@example.com', 'password123')
        .subscribe({ error });

      httpTesting.expectOne(`${apiUrl}/sign-up/email`).flush({});
      httpTesting.expectOne(`${apiUrl}/get-session`).flush(
        {},
        { status: 500, statusText: 'Internal Server Error' },
      );

      expect(error).toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
    });

    it('should clear the session and notify immediately after successful sign-out', () => {
      initializeSession();

      notify.mockImplementation(() => {
        expect(service.session()).toBeNull();
      });

      service.signOut().subscribe();

      expect(notify).not.toHaveBeenCalled();
      expect(service.session()).toEqual(mockSession);

      httpTesting.expectOne(`${apiUrl}/sign-out`).flush({});

      expect(service.session()).toBeNull();
      expect(notify).toHaveBeenCalledExactlyOnceWith();

      httpTesting.expectNone(`${apiUrl}/get-session`);

      expect(notify).toHaveBeenCalledTimes(1);
    });

    it('should complete successful sign-out without retrieving a session', () => {
      initializeSession();

      const next = vi.fn();
      const error = vi.fn();
      const complete = vi.fn();

      service.signOut().subscribe({ next, error, complete });

      httpTesting.expectOne(`${apiUrl}/sign-out`).flush(null, {
        status: 204,
        statusText: 'No Content',
      });

      httpTesting.expectNone(`${apiUrl}/get-session`);
      expect(next).toHaveBeenCalledExactlyOnceWith(null);
      expect(error).not.toHaveBeenCalled();
      expect(complete).toHaveBeenCalledTimes(1);
      expect(service.session()).toBeNull();
      expect(notify).toHaveBeenCalledExactlyOnceWith();
    });

    it('should preserve the session and not notify after a sign-out network failure', () => {
      initializeSession();

      const error = vi.fn();

      service.signOut().subscribe({ error });

      httpTesting.expectOne(`${apiUrl}/sign-out`)
        .error(new ProgressEvent('error'));

      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({ status: 0 }),
      );
      expect(service.session()).toEqual(mockSession);
      expect(notify).not.toHaveBeenCalled();
      httpTesting.expectNone(`${apiUrl}/get-session`);
    });

    it('should not clear the session when sign-out is cancelled', () => {
      initializeSession();

      const subscription = service.signOut().subscribe();
      const request = httpTesting.expectOne(`${apiUrl}/sign-out`);

      subscription.unsubscribe();

      expect(request.cancelled).toBe(true);
      expect(service.session()).toEqual(mockSession);
      expect(notify).not.toHaveBeenCalled();
      httpTesting.expectNone(`${apiUrl}/get-session`);
    });

    it('should allow a successful sign-out retry after a failed attempt', () => {
      initializeSession();

      const error = vi.fn();

      service.signOut().subscribe({ error });

      httpTesting.expectOne(`${apiUrl}/sign-out`).flush(
        {},
        { status: 503, statusText: 'Service Unavailable' },
      );

      expect(error).toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();

      const next = vi.fn();

      service.signOut().subscribe(next);
      httpTesting.expectOne(`${apiUrl}/sign-out`).flush({});

      expect(next).toHaveBeenCalledExactlyOnceWith(null);
      expect(service.session()).toBeNull();
      expect(notify).toHaveBeenCalledExactlyOnceWith();
      httpTesting.expectNone(`${apiUrl}/get-session`);
    });

    it('should not notify when sign-out fails', () => {
      initializeSession();

      const error = vi.fn();

      service.signOut().subscribe({ error });

      httpTesting.expectOne(`${apiUrl}/sign-out`).flush(
        {},
        { status: 500, statusText: 'Internal Server Error' },
      );

      expect(error).toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
      expect(service.session()).toEqual(mockSession);
    });

    it('should not notify when the session is refreshed directly', () => {
      initializeSession();

      expect(notify).not.toHaveBeenCalled();
    });

    it('should not notify when clearing the local session directly', () => {
      initializeSession();

      service.clearSession();

      expect(service.session()).toBeNull();
      expect(notify).not.toHaveBeenCalled();
    });

    it('should not notify when checking username availability', () => {
      service.isUsernameAvailable('testuser').subscribe();

      httpTesting.expectOne(`${apiUrl}/is-username-available`)
        .flush({ available: true });

      expect(notify).not.toHaveBeenCalled();
    });

    it('should allow refreshing a session initially set to null', () => {
      const next = vi.fn();

      service.getSession(null).subscribe(next);

      httpTesting.expectOne(`${apiUrl}/get-session`).flush(mockSession);

      expect(next).toHaveBeenCalledWith(mockSession);
      expect(service.session()).toEqual(mockSession);
    });

    it('should ignore a null-snapshot refresh if a session has since been established', () => {
      const next = vi.fn();
      const complete = vi.fn();

      service.getSession(null).subscribe({ next, complete });

      const staleRequest = httpTesting.expectOne(`${apiUrl}/get-session`);

      initializeSession();
      const currentSession = service.session();

      staleRequest.flush(null);

      expect(next).not.toHaveBeenCalled();
      expect(complete).toHaveBeenCalledTimes(1);
      expect(service.session()).toBe(currentSession);
      expect(notify).not.toHaveBeenCalled();
    });
  });
});
