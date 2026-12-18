import {
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { AuthSessionMonitor } from './auth-session.monitor';
import { authInterceptor } from '../auth.interceptor';
import { AuthSession } from '../auth.model';
import { AuthService } from '../auth.service';
import { AuthSessionChannel } from '../session/auth-session-channel';

const SESSION_URL = '/api/auth/get-session';

function createSession(
  expiresIn = 3_600_000,
  id = 'session-id',
): AuthSession {
  return {
    user: {
      id: 'user-id',
      name: 'Test User',
      email: 'test@example.com',
      emailVerified: true,
      image: null,
      role: 'user',
    },
    session: {
      id,
      userId: 'user-id',
      expiresAt: new Date(
        Date.now() + expiresIn,
      ).toISOString(),
    },
  };
}

describe('AuthSessionMonitor', () => {
  let monitor: AuthSessionMonitor;
  let authService: AuthService;
  let httpTesting: HttpTestingController;
  let router: Router;
  let changes: Subject<void>;
  const startChannel = vi.fn();
  const notify = vi.fn();

  beforeEach(() => {
    changes = new Subject<void>();
    startChannel.mockReset();
    notify.mockReset();

    vi.useFakeTimers({
      toFake: [
        'Date',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
      ],
    });

    vi.setSystemTime(
      new Date('2026-12-17T12:00:00.000Z'),
    );

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(
          withInterceptors([authInterceptor]),
        ),
        provideHttpClientTesting(),
        {
          provide: AuthSessionChannel,
          useValue: {
            start: startChannel,
            notify,
            changes$: changes.asObservable(),
          },
        },
      ],
    });

    monitor = TestBed.inject(AuthSessionMonitor);
    authService = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigateByUrl')
      .mockResolvedValue(true);
  });

  afterEach(() => {
    try {
      httpTesting.verify();
    } finally {
      TestBed.resetTestingModule();
      changes.complete();

      vi.clearAllTimers();
      vi.useRealTimers();
      vi.restoreAllMocks();
    }
  });

  function start(
    session: AuthSession | null = null,
  ): void {
    authService.session.set(session);

    monitor.start();

    TestBed.tick();
  }

  function focusWindow(): void {
    window.dispatchEvent(new Event('focus'));
  }

  function expectLoginRedirect(): void {
    expect(router.navigateByUrl).toHaveBeenCalledWith(
      '/login',
      { replaceUrl: true },
    );
  }

  describe('Initialization', () => {
    it('should not request a session when starting unauthenticated', () => {
      start();

      httpTesting.expectNone(SESSION_URL);

      expect(authService.session()).toBeNull();
    });

    it('should not immediately refresh an existing valid session', () => {
      start(createSession());

      httpTesting.expectNone(SESSION_URL);
    });

    it('should support multiple start calls without duplicate requests', () => {
      start(createSession());

      monitor.start();
      monitor.start();

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());

      httpTesting.expectNone(SESSION_URL);
    });

    it('should not perform continuous polling', () => {
      start(createSession());

      vi.advanceTimersByTime(300_000);

      httpTesting.expectNone(SESSION_URL);
    });
  });

  describe('Window focus', () => {
    it('should refresh an authenticated session on focus', () => {
      start(createSession());

      focusWindow();

      const request = httpTesting.expectOne(
        SESSION_URL,
      );

      expect(request.request.method).toBe('GET');
      expect(request.request.withCredentials).toBe(true);

      request.flush(createSession());
    });

    it('should not refresh an unauthenticated session on focus', () => {
      start();

      focusWindow();

      httpTesting.expectNone(SESSION_URL);
    });

    it('should not refresh again within thirty seconds', () => {
      start(createSession());

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());

      TestBed.tick();

      vi.advanceTimersByTime(29_999);

      focusWindow();

      httpTesting.expectNone(SESSION_URL);
    });

    it('should allow another refresh after thirty seconds', () => {
      start(createSession());

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());

      TestBed.tick();

      vi.advanceTimersByTime(30_000);

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });

    it('should not make simultaneous refresh requests', () => {
      start(createSession());

      focusWindow();

      const request = httpTesting.expectOne(
        SESSION_URL,
      );

      focusWindow();
      focusWindow();

      httpTesting.expectNone(SESSION_URL);

      request.flush(createSession());
    });

    it('should refresh a session created after the monitor starts', () => {
      start();

      authService.session.set(createSession());

      TestBed.tick();

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });
  });

  describe('Document visibility', () => {
    it('should refresh when the document becomes visible', () => {
      start(createSession());

      vi.spyOn(
        document,
        'visibilityState',
        'get',
      ).mockReturnValue('visible');

      document.dispatchEvent(
        new Event('visibilitychange'),
      );

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });

    it('should not refresh when the document becomes hidden', () => {
      start(createSession());

      vi.spyOn(
        document,
        'visibilityState',
        'get',
      ).mockReturnValue('hidden');

      document.dispatchEvent(
        new Event('visibilitychange'),
      );

      httpTesting.expectNone(SESSION_URL);
    });

    it('should avoid duplicate requests from visibility and focus events', () => {
      start(createSession());

      vi.spyOn(
        document,
        'visibilityState',
        'get',
      ).mockReturnValue('visible');

      document.dispatchEvent(
        new Event('visibilitychange'),
      );

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());

      httpTesting.expectNone(SESSION_URL);
    });
  });

  describe('Session expiration', () => {
    it('should not refresh before the expiration date', () => {
      start(createSession(10_000));

      vi.advanceTimersByTime(9_999);

      httpTesting.expectNone(SESSION_URL);
    });

    it('should refresh when the expiration date is reached', () => {
      start(createSession(10_000));

      vi.advanceTimersByTime(10_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });

    it('should update the session when the backend renews it', () => {
      start(createSession(10_000));

      vi.advanceTimersByTime(10_000);

      const renewedSession = createSession(60_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(renewedSession);

      expect(authService.session()).toEqual(
        renewedSession,
      );

      expect(authService.isAuthenticated()).toBe(true);

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('should schedule a new check using the renewed expiration date', () => {
      start(createSession(10_000));

      vi.advanceTimersByTime(10_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession(20_000));

      TestBed.tick();

      vi.advanceTimersByTime(19_999);

      httpTesting.expectNone(SESSION_URL);

      vi.advanceTimersByTime(1);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });

    it('should clear the session when the backend returns null', () => {
      start(createSession(10_000));

      vi.advanceTimersByTime(10_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null);

      expect(authService.session()).toBeNull();
      expect(authService.isAuthenticated()).toBe(false);

      expectLoginRedirect();
    });

    it('should handle a session that expired while the page was open', () => {
      start(createSession(5_000));

      vi.advanceTimersByTime(5_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null);

      expect(authService.session()).toBeNull();

      expectLoginRedirect();
    });

    it('should not schedule an expiration check for an invalid date', () => {
      const session = createSession();

      session.session.expiresAt = 'invalid-date';

      start(session);

      vi.advanceTimersByTime(3_600_000);

      httpTesting.expectNone(SESSION_URL);
    });

    it('should handle expiration dates beyond the maximum JavaScript timeout', () => {
      const maximumTimeout = 2_147_483_647;

      start(createSession(maximumTimeout + 1_000));

      vi.advanceTimersByTime(maximumTimeout);

      httpTesting.expectNone(SESSION_URL);

      vi.advanceTimersByTime(1_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });
  });

  describe('Invalidated sessions', () => {
    it('should redirect to login when a focus refresh returns null', () => {
      start(createSession());

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null);

      expect(authService.session()).toBeNull();

      expectLoginRedirect();
    });

    it('should handle an unauthorized session through the interceptor', () => {
      start(createSession());

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null, {
          status: 401,
          statusText: 'Unauthorized',
        });

      expect(authService.session()).toBeNull();

      expectLoginRedirect();

      expect(router.navigateByUrl)
        .toHaveBeenCalledTimes(1);
    });

    it('should stop monitoring after session invalidation', () => {
      start(createSession(10_000));

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null);

      TestBed.tick();

      vi.advanceTimersByTime(300_000);

      focusWindow();

      httpTesting.expectNone(SESSION_URL);
    });
  });

  describe('Network and server errors', () => {
    it('should preserve the session when the server is unavailable', () => {
      const session = createSession();

      start(session);

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null, {
          status: 503,
          statusText: 'Service Unavailable',
        });

      expect(authService.session()).toEqual(session);

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('should preserve the session when the network fails', () => {
      const session = createSession();

      start(session);

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .error(new ProgressEvent('error'));

      expect(authService.session()).toEqual(session);

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('should preserve the session after a server error', () => {
      const session = createSession();

      start(session);

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null, {
          status: 500,
          statusText: 'Internal Server Error',
        });

      expect(authService.session()).toEqual(session);

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('should retry an expired session after sixty seconds when validation fails', () => {
      start(createSession(1_000));

      vi.advanceTimersByTime(1_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(null, {
          status: 503,
          statusText: 'Service Unavailable',
        });

      vi.advanceTimersByTime(59_999);

      httpTesting.expectNone(SESSION_URL);

      vi.advanceTimersByTime(1);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });

    it('should cancel a refresh that exceeds the request timeout', () => {
      const session = createSession();

      start(session);

      focusWindow();

      const request = httpTesting.expectOne(
        SESSION_URL,
      );

      vi.advanceTimersByTime(10_000);

      expect(request.cancelled).toBe(true);
      expect(authService.session()).toEqual(session);

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('should allow another refresh after a timed-out request', () => {
      start(createSession());

      focusWindow();

      const request = httpTesting.expectOne(
        SESSION_URL,
      );

      vi.advanceTimersByTime(10_000);

      expect(request.cancelled).toBe(true);

      vi.advanceTimersByTime(20_000);

      focusWindow();

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });
  });

  describe('Session changes and concurrent operations', () => {
    it('should cancel an expiration check after logout', () => {
      start(createSession(10_000));

      authService.clearSession();

      TestBed.tick();

      vi.advanceTimersByTime(10_000);

      httpTesting.expectNone(SESSION_URL);
    });

    it('should replace the expiration timer when the session changes', () => {
      start(createSession(10_000));

      authService.session.set(
        createSession(20_000, 'new-session'),
      );

      TestBed.tick();

      vi.advanceTimersByTime(10_000);

      httpTesting.expectNone(SESSION_URL);

      vi.advanceTimersByTime(10_000);

      httpTesting
        .expectOne(SESSION_URL)
        .flush(createSession());
    });

    it('should ignore a refresh response received after logout', () => {
      const session = createSession();

      start(session);

      focusWindow();

      const request = httpTesting.expectOne(
        SESSION_URL,
      );

      authService.clearSession();

      TestBed.tick();

      request.flush(session);

      expect(authService.session()).toBeNull();

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('should not overwrite a newly created session with an old response', () => {
      const oldSession = createSession(
        60_000,
        'old-session',
      );

      start(oldSession);

      focusWindow();

      const request = httpTesting.expectOne(
        SESSION_URL,
      );

      const newSession = createSession(
        120_000,
        'new-session',
      );

      authService.session.set(newSession);

      TestBed.tick();

      request.flush(oldSession);

      expect(authService.session()).toEqual(
        newSession,
      );
    });

    it('should not clear a new session when an old refresh returns null', () => {
      start(createSession(60_000, 'old-session'));

      focusWindow();

      const request = httpTesting.expectOne(
        SESSION_URL,
      );

      const newSession = createSession(
        120_000,
        'new-session',
      );

      authService.session.set(newSession);

      TestBed.tick();

      request.flush(null);

      expect(authService.session()).toEqual(
        newSession,
      );

      expect(router.navigateByUrl)
        .not.toHaveBeenCalled();
    });

    it('should not refresh on focus after logout', () => {
      start(createSession());

      authService.clearSession();

      TestBed.tick();

      focusWindow();

      httpTesting.expectNone(SESSION_URL);
    });
  });

  describe('Cross-tab synchronization', () => {
    it('should start the session channel when the monitor starts', () => {
      expect(startChannel).not.toHaveBeenCalled();

      start();

      expect(startChannel).toHaveBeenCalledTimes(1);
    });

    it('should start the session channel only once', () => {
      start();

      monitor.start();
      monitor.start();

      expect(startChannel).toHaveBeenCalledTimes(1);

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(null);
      httpTesting.expectNone(SESSION_URL);
    });

    it('should ignore notifications before the monitor starts', () => {
      changes.next();

      httpTesting.expectNone(SESSION_URL);
    });

    it('should refresh an authenticated session after a notification', () => {
      start(createSession());

      changes.next();

      const request = httpTesting.expectOne(SESSION_URL);

      expect(request.request.method).toBe('GET');
      expect(request.request.withCredentials).toBe(true);

      const refreshed = createSession(60_000);

      request.flush(refreshed);

      expect(authService.session()).toEqual(refreshed);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
      expect(notify).not.toHaveBeenCalled();
    });

    it('should discover a session created in another tab', () => {
      start();

      changes.next();

      const session = createSession();

      httpTesting.expectOne(SESSION_URL).flush(session);

      expect(authService.session()).toEqual(session);
      expect(authService.isAuthenticated()).toBe(true);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should remain unauthenticated when the backend returns null', () => {
      start();

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(null);

      expect(authService.session()).toBeNull();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should detect a logout from another tab', () => {
      start(createSession());

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(null);

      expect(authService.session()).toBeNull();
      expect(authService.isAuthenticated()).toBe(false);

      expectLoginRedirect();

      expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
      expect(notify).not.toHaveBeenCalled();
    });

    it.each([
      '/login',
      '/register',
      '/login?returnUrl=%2F',
      '/register#form',
    ])('should redirect to home when another tab signs in while on %s', (url) => {
      vi.spyOn(router, 'url', 'get').mockReturnValue(url);

      start();

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(createSession());

      expect(router.navigateByUrl).toHaveBeenCalledExactlyOnceWith(
        '/',
        { replaceUrl: true },
      );
    });

    it('should preserve the current page when a session is discovered outside guest routes', () => {
      vi.spyOn(router, 'url', 'get').mockReturnValue('/environments');

      start();

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(createSession());

      expect(authService.isAuthenticated()).toBe(true);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should replace the session if another tab changes accounts', () => {
      start(createSession(60_000, 'old-session'));

      const session = createSession(120_000, 'new-session');
      const newSession: AuthSession = {
        user: { ...session.user, id: 'other-user' },
        session: { ...session.session, userId: 'other-user' },
      };

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(newSession);

      expect(authService.session()).toEqual(newSession);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should bypass the focus refresh interval', () => {
      start(createSession());

      focusWindow();

      httpTesting.expectOne(SESSION_URL).flush(createSession());

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(createSession());

      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should refresh even while the document is hidden', () => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

      start();

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(createSession());

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should cancel an active focus refresh before processing a notification', () => {
      start(createSession());

      focusWindow();

      const previousRequest = httpTesting.expectOne(SESSION_URL);

      changes.next();

      expect(previousRequest.cancelled).toBe(true);

      httpTesting.expectOne(SESSION_URL).flush(null);

      expect(authService.session()).toBeNull();
      expectLoginRedirect();
    });

    it('should cancel an active notification refresh when another notification arrives', () => {
      start();

      changes.next();

      const previousRequest = httpTesting.expectOne(SESSION_URL);

      changes.next();

      expect(previousRequest.cancelled).toBe(true);

      const session = createSession();

      httpTesting.expectOne(SESSION_URL).flush(session);

      expect(authService.session()).toEqual(session);
      httpTesting.expectNone(SESSION_URL);
    });

    it('should ignore a notification response if a local login has occurred', () => {
      start();

      changes.next();

      const request = httpTesting.expectOne(SESSION_URL);

      const localSession = createSession(60_000, 'local-session');

      authService.session.set(localSession);

      TestBed.tick();

      request.flush(null);

      expect(authService.session()).toBe(localSession);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should preserve an existing session if notification refresh fails', () => {
      const session = createSession();

      start(session);

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(null, {
        status: 503,
        statusText: 'Service Unavailable',
      });

      expect(authService.session()).toBe(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should remain unauthenticated if notification refresh fails without a session', () => {
      start();

      changes.next();

      httpTesting.expectOne(SESSION_URL).error(new ProgressEvent('error'));

      expect(authService.session()).toBeNull();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should accept another notification after a failed refresh', () => {
      start();

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(null, {
        status: 503,
        statusText: 'Service Unavailable',
      });

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(createSession());

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should cancel notification refresh after the request timeout', () => {
      start();

      changes.next();

      const request = httpTesting.expectOne(SESSION_URL);

      vi.advanceTimersByTime(10_000);

      expect(request.cancelled).toBe(true);
      expect(authService.session()).toBeNull();

      changes.next();

      httpTesting.expectOne(SESSION_URL).flush(createSession());

      expect(authService.isAuthenticated()).toBe(true);
    });

    it('should unsubscribe from notifications when destroyed', () => {
      start();

      expect(changes.observed).toBe(true);

      TestBed.resetTestingModule();

      expect(changes.observed).toBe(false);

      changes.next();

      httpTesting.expectNone(SESSION_URL);
    });

    it('should cancel an active notification refresh when destroyed', () => {
      start();

      changes.next();

      const request = httpTesting.expectOne(SESSION_URL);

      TestBed.resetTestingModule();

      expect(request.cancelled).toBe(true);
    });
  });
});
