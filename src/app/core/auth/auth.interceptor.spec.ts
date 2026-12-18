import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { AuthSession } from './auth.model';

function createSession(id = 'session-id'): AuthSession {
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
      expiresAt: '2099-12-31T23:59:59.000Z',
    },
  };
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(
          withInterceptors([authInterceptor]),
        ),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    httpTesting.verify();
    vi.restoreAllMocks();
  });

  function expectLoginRedirect(): void {
    expect(router.navigateByUrl).toHaveBeenCalledWith(
      '/login',
      { replaceUrl: true },
    );
  }

  function failRequest(
    url: string,
    status: number,
    method: 'GET' | 'POST' = 'GET',
  ) {
    const errorHandler = vi.fn();

    http.request(method, url).subscribe({
      error: errorHandler,
    });

    const request = httpTesting.expectOne({
      method,
      url,
    });

    request.flush(
      { code: 'TEST_ERROR' },
      {
        status,
        statusText: 'Test error',
      },
    );

    return errorHandler;
  }

  describe('Successful requests', () => {
    it('should forward successful responses', () => {
      const responseHandler = vi.fn();
      const response = { success: true };

      http.get('/api/simulations').subscribe({
        next: responseHandler,
      });

      httpTesting
        .expectOne('/api/simulations')
        .flush(response);

      expect(responseHandler).toHaveBeenCalledWith(response);
    });

    it('should preserve an authenticated session after a successful request', () => {
      const session = createSession();

      authService.session.set(session);

      http.get('/api/simulations').subscribe();

      httpTesting
        .expectOne('/api/simulations')
        .flush([]);

      expect(authService.session()).toEqual(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should preserve an unauthenticated state after a public request', () => {
      http.get('/api/public').subscribe();

      httpTesting
        .expectOne('/api/public')
        .flush({ success: true });

      expect(authService.session()).toBeNull();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should forward the original HTTP request', () => {
      const body = { name: 'Simulation' };

      http.post('/api/simulations', body, {
        withCredentials: true,
      }).subscribe();

      const request = httpTesting.expectOne(
        '/api/simulations',
      );

      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual(body);
      expect(request.request.withCredentials).toBe(true);

      request.flush({ success: true });
    });
  });

  describe('HTTP 401', () => {
    it('should clear an authenticated session', () => {
      authService.session.set(createSession());

      failRequest('/api/simulations', 401);

      expect(authService.session()).toBeNull();
      expect(authService.isAuthenticated()).toBe(false);
    });

    it('should redirect an authenticated user to login', () => {
      authService.session.set(createSession());

      failRequest('/api/simulations', 401);

      expectLoginRedirect();
    });

    it('should not redirect an unauthenticated user', () => {
      failRequest('/api/simulations', 401);

      expect(authService.session()).toBeNull();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should propagate the original HTTP error', () => {
      authService.session.set(createSession());

      const errorHandler = failRequest(
        '/api/simulations',
        401,
      );

      expect(errorHandler).toHaveBeenCalledOnce();

      expect(errorHandler).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 401,
          error: { code: 'TEST_ERROR' },
        }),
      );
    });

    it('should not make an additional sign-out request', () => {
      authService.session.set(createSession());

      failRequest('/api/simulations', 401);

      httpTesting.expectNone('/api/auth/sign-out');
    });

    it('should handle protected requests containing query parameters', () => {
      authService.session.set(createSession());

      failRequest('/api/simulations?page=1', 401);

      expect(authService.session()).toBeNull();
      expectLoginRedirect();
    });

    it('should handle unauthorized POST requests', () => {
      authService.session.set(createSession());

      failRequest('/api/simulations', 401, 'POST');

      expect(authService.session()).toBeNull();
      expectLoginRedirect();
    });
  });

  describe('Other HTTP errors', () => {
    it.each([
      400,
      403,
      404,
      409,
      422,
      429,
      500,
      502,
      503,
      504,
    ])('should preserve the session for status %s', (status) => {
      const session = createSession();

      authService.session.set(session);

      const errorHandler = failRequest(
        '/api/simulations',
        status,
      );

      expect(authService.session()).toEqual(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();

      expect(errorHandler).toHaveBeenCalledWith(
        expect.objectContaining({ status }),
      );
    });

    it('should preserve the session when the network is unavailable', () => {
      const session = createSession();
      const errorHandler = vi.fn();

      authService.session.set(session);

      http.get('/api/simulations').subscribe({
        error: errorHandler,
      });

      httpTesting
        .expectOne('/api/simulations')
        .error(new ProgressEvent('error'));

      expect(authService.session()).toEqual(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();

      expect(errorHandler).toHaveBeenCalledWith(
        expect.objectContaining({ status: 0 }),
      );
    });
  });

  describe('Authentication endpoints', () => {
    it.each([
      '/api/auth/sign-in/email',
      '/api/auth/sign-in/username',
      '/api/auth/sign-up/email',
      '/api/auth/sign-out',
      '/api/auth/is-username-available',
    ])('should not intercept authentication failures on %s', (url) => {
      const session = createSession();

      authService.session.set(session);

      const errorHandler = failRequest(
        url,
        401,
        'POST',
      );

      expect(authService.session()).toEqual(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();

      expect(errorHandler).toHaveBeenCalledWith(
        expect.objectContaining({ status: 401 }),
      );
    });

    it('should not redirect a visitor after invalid login credentials', () => {
      const errorHandler = failRequest(
        '/api/auth/sign-in/email',
        401,
        'POST',
      );

      expect(authService.session()).toBeNull();
      expect(router.navigateByUrl).not.toHaveBeenCalled();

      expect(errorHandler).toHaveBeenCalledWith(
        expect.objectContaining({ status: 401 }),
      );
    });
  });

  describe('Session endpoint', () => {
    it('should clear the session when get-session returns 401', () => {
      authService.session.set(createSession());

      const errorHandler = vi.fn();

      authService.getSession().subscribe({
        error: errorHandler,
      });

      httpTesting
        .expectOne('/api/auth/get-session')
        .flush(
          { message: 'Session expired' },
          {
            status: 401,
            statusText: 'Unauthorized',
          },
        );

      expect(authService.session()).toBeNull();
      expectLoginRedirect();

      expect(errorHandler).toHaveBeenCalledWith(
        expect.objectContaining({ status: 401 }),
      );
    });

    it('should not redirect when get-session returns 401 without a previous session', () => {
      failRequest('/api/auth/get-session', 401);

      expect(authService.session()).toBeNull();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should handle query parameters on get-session', () => {
      authService.session.set(createSession());

      failRequest('/api/auth/get-session?refresh=true', 401);

      expect(authService.session()).toBeNull();
      expectLoginRedirect();
    });

    it('should allow AuthService to update the session normally', () => {
      const session = createSession();

      authService.getSession().subscribe();

      httpTesting
        .expectOne('/api/auth/get-session')
        .flush(session);

      expect(authService.session()).toEqual(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should allow AuthService to clear a session returned as null', () => {
      authService.session.set(createSession());

      authService.getSession().subscribe();

      httpTesting
        .expectOne('/api/auth/get-session')
        .flush(null);

      expect(authService.session()).toBeNull();
    });
  });

  describe('Requests outside the API', () => {
    it.each([
      '/assets/config.json',
      '/logos/simulable-dark.svg',
      'https://example.com/api/resource',
      '/api-public/resource',
    ])('should ignore unauthorized responses from %s', (url) => {
      const session = createSession();

      authService.session.set(session);

      const errorHandler = failRequest(url, 401);

      expect(authService.session()).toEqual(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();

      expect(errorHandler).toHaveBeenCalledOnce();
    });
  });

  describe('Concurrent requests', () => {
    it('should redirect only once when multiple requests return 401', () => {
      authService.session.set(createSession());

      const firstError = vi.fn();
      const secondError = vi.fn();

      http.get('/api/simulations').subscribe({
        error: firstError,
      });

      http.get('/api/challenges').subscribe({
        error: secondError,
      });

      const firstRequest = httpTesting.expectOne(
        '/api/simulations',
      );

      const secondRequest = httpTesting.expectOne(
        '/api/challenges',
      );

      firstRequest.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });

      secondRequest.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });

      expect(authService.session()).toBeNull();

      expect(router.navigateByUrl).toHaveBeenCalledTimes(1);

      expect(firstError).toHaveBeenCalledOnce();
      expect(secondError).toHaveBeenCalledOnce();
    });

    it('should not clear a newly authenticated session because of an old request', () => {
      authService.session.set(createSession('old-session'));

      const errorHandler = vi.fn();

      http.get('/api/simulations').subscribe({
        error: errorHandler,
      });

      const request = httpTesting.expectOne(
        '/api/simulations',
      );

      const newSession = createSession('new-session');

      authService.session.set(newSession);

      request.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });

      expect(authService.session()).toEqual(newSession);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
      expect(errorHandler).toHaveBeenCalledOnce();
    });

    it('should not clear a session created after an unauthenticated request', () => {
      const errorHandler = vi.fn();

      http.get('/api/simulations').subscribe({
        error: errorHandler,
      });

      const request = httpTesting.expectOne(
        '/api/simulations',
      );

      const session = createSession();

      authService.session.set(session);

      request.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });

      expect(authService.session()).toEqual(session);
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('should not redirect when the user has already logged out', () => {
      authService.session.set(createSession());

      http.get('/api/simulations').subscribe({
        error: vi.fn(),
      });

      const request = httpTesting.expectOne(
        '/api/simulations',
      );

      authService.clearSession();

      request.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });

      expect(authService.session()).toBeNull();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  });
});