import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  provideRouter,
  Router,
  Routes,
} from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { authGuard } from './guards/auth.guard';
import { guestGuard } from './guards/guest.guard';
import { roleGuard } from './guards/role.guard';
import { AuthService } from './auth.service';
import { AuthSession } from './auth.model';

@Component({
  selector: 'app-test-page',
  template: '<p>{{ label }}</p>',
})
class TestPage {
  private readonly route = inject(ActivatedRoute);

  protected readonly label = String(
    this.route.snapshot.data['label'],
  );
}

const testRoutes: Routes = [
  {
    path: '',
    component: TestPage,
    data: { label: 'Home' },
  },
  {
    path: 'login',
    component: TestPage,
    canActivate: [guestGuard],
    data: { label: 'Login' },
  },
  {
    path: 'register',
    component: TestPage,
    canActivate: [guestGuard],
    data: { label: 'Register' },
  },
  {
    path: 'account',
    component: TestPage,
    canActivate: [authGuard],
    data: { label: 'Account' },
  },
  {
    path: 'admin',
    component: TestPage,
    canActivate: [roleGuard('admin')],
    data: { label: 'Admin dashboard' },
  },
  {
    path: 'shared',
    component: TestPage,
    canActivate: [roleGuard('user', 'admin')],
    data: { label: 'Shared page' },
  },
];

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

describe('Authentication routing', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let authService: AuthService;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(testRoutes),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);

    harness = await RouterTestingHarness.create();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  async function expectNavigation(
    requestedUrl: string,
    expectedUrl: string,
    expectedContent: string,
  ): Promise<void> {
    await harness.navigateByUrl(requestedUrl);

    expect(router.url).toBe(expectedUrl);
    expect(harness.routeNativeElement?.textContent)
      .toContain(expectedContent);
  }

  describe('Unauthenticated visitor', () => {
    it('should allow access to the home page', async () => {
      await expectNavigation('/', '/', 'Home');
    });

    it('should allow access to login', async () => {
      await expectNavigation('/login', '/login', 'Login');
    });

    it('should allow access to registration', async () => {
      await expectNavigation('/register', '/register', 'Register');
    });

    it('should redirect a protected account route to login', async () => {
      await expectNavigation('/account', '/login', 'Login');
    });

    it('should redirect an admin route to login', async () => {
      await expectNavigation('/admin', '/login', 'Login');
    });

    it('should redirect a shared protected route to login', async () => {
      await expectNavigation('/shared', '/login', 'Login');
    });
  });

  describe('Authenticated user', () => {
    beforeEach(() => {
      authService.session.set(createSession('user'));
    });

    it('should allow access to the home page', async () => {
      await expectNavigation('/', '/', 'Home');
    });

    it('should redirect login to home', async () => {
      await expectNavigation('/login', '/', 'Home');
    });

    it('should redirect registration to home', async () => {
      await expectNavigation('/register', '/', 'Home');
    });

    it('should allow access to the account page', async () => {
      await expectNavigation('/account', '/account', 'Account');
    });

    it('should deny access to the admin dashboard', async () => {
      await expectNavigation('/admin', '/', 'Home');
    });

    it('should allow access to a shared protected page', async () => {
      await expectNavigation(
        '/shared',
        '/shared',
        'Shared page',
      );
    });
  });

  describe('Authenticated administrator', () => {
    beforeEach(() => {
      authService.session.set(createSession('admin'));
    });

    it('should allow access to the home page', async () => {
      await expectNavigation('/', '/', 'Home');
    });

    it('should redirect login to home', async () => {
      await expectNavigation('/login', '/', 'Home');
    });

    it('should redirect registration to home', async () => {
      await expectNavigation('/register', '/', 'Home');
    });

    it('should allow access to the account page', async () => {
      await expectNavigation('/account', '/account', 'Account');
    });

    it('should allow access to the admin dashboard', async () => {
      await expectNavigation(
        '/admin',
        '/admin',
        'Admin dashboard',
      );
    });

    it('should allow access to a shared protected page', async () => {
      await expectNavigation(
        '/shared',
        '/shared',
        'Shared page',
      );
    });
  });

  describe('Missing or unsupported role', () => {
    it.each([
      undefined,
      null,
      '',
      'unknown',
      'ADMIN',
    ])('should deny admin access for role %s', async (role) => {
      authService.session.set(createSession(role));

      await expectNavigation('/admin', '/', 'Home');
    });

    it('should allow general authenticated routes without a role', async () => {
      authService.session.set(createSession());

      await expectNavigation('/account', '/account', 'Account');
    });

    it('should deny shared role-restricted routes without a role', async () => {
      authService.session.set(createSession());

      await expectNavigation('/shared', '/', 'Home');
    });
  });

  describe('Authentication state changes', () => {
    it('should allow protected navigation after login', async () => {
      await expectNavigation('/account', '/login', 'Login');

      authService.session.set(createSession('user'));

      await expectNavigation('/account', '/account', 'Account');
    });

    it('should deny protected navigation after logout', async () => {
      authService.session.set(createSession('user'));

      await expectNavigation('/account', '/account', 'Account');

      authService.session.set(null);

      await expectNavigation('/shared', '/login', 'Login');
    });

    it('should allow login navigation after logout', async () => {
      authService.session.set(createSession('user'));

      await expectNavigation('/login', '/', 'Home');

      authService.session.set(null);

      await expectNavigation('/login', '/login', 'Login');
    });

    it('should deny guest routes after login', async () => {
      await expectNavigation('/login', '/login', 'Login');

      authService.session.set(createSession('user'));

      await expectNavigation('/register', '/', 'Home');
    });
  });

  describe('Role changes', () => {
    it('should allow admin access after a role upgrade', async () => {
      authService.session.set(createSession('user'));

      await expectNavigation('/admin', '/', 'Home');

      authService.session.set(createSession('admin'));

      await expectNavigation(
        '/admin',
        '/admin',
        'Admin dashboard',
      );
    });

    it('should deny admin access after a role downgrade', async () => {
      authService.session.set(createSession('admin'));

      await expectNavigation(
        '/admin',
        '/admin',
        'Admin dashboard',
      );

      authService.session.set(createSession('user'));

      await expectNavigation('/', '/', 'Home');
      await expectNavigation('/admin', '/', 'Home');
    });
  });

  describe('HTTP requests', () => {
    it('should not perform HTTP requests during guest navigation', async () => {
      await harness.navigateByUrl('/');
      await harness.navigateByUrl('/account');
      await harness.navigateByUrl('/register');

      httpTesting.expectNone(() => true);
    });

    it('should not perform HTTP requests during authenticated navigation', async () => {
      authService.session.set(createSession('admin'));

      await harness.navigateByUrl('/account');
      await harness.navigateByUrl('/admin');
      await harness.navigateByUrl('/shared');

      httpTesting.expectNone(() => true);
    });
  });
});