import { FormControl, Validators } from '@angular/forms';
import { of, Subject, throwError } from 'rxjs';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { AuthService } from '../auth.service';
import { usernameAvailabilityValidator } from './auth.validators';

describe('usernameAvailabilityValidator', () => {
  const isUsernameAvailable = vi.fn<
    AuthService['isUsernameAvailable']
  >();

  const authService = {
    isUsernameAvailable,
  } as unknown as AuthService;

  function createControl(): FormControl<string> {
    return new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(30),
        Validators.pattern(/^[a-zA-Z0-9_.]+$/),
      ],
      asyncValidators: [
        usernameAvailabilityValidator(authService),
      ],
    });
  }

  beforeEach(() => {
    vi.useFakeTimers();

    isUsernameAvailable.mockReset();
    isUsernameAvailable.mockReturnValue(
      of({ available: true }),
    );
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  describe('Synchronous validation', () => {
    it('should not check an empty username', async () => {
      const control = createControl();

      await vi.advanceTimersByTimeAsync(500);

      expect(control.hasError('required')).toBe(true);
      expect(isUsernameAvailable).not.toHaveBeenCalled();
    });

    it.each(['a', 'ab'])(
      'should not check a username that is too short: %s',
      async (username) => {
        const control = createControl();

        control.setValue(username);

        await vi.advanceTimersByTimeAsync(500);

        expect(control.hasError('minlength')).toBe(true);
        expect(isUsernameAvailable).not.toHaveBeenCalled();
      },
    );

    it('should not check a username that is too long', async () => {
      const control = createControl();

      control.setValue('a'.repeat(31));

      await vi.advanceTimersByTimeAsync(500);

      expect(control.hasError('maxlength')).toBe(true);
      expect(isUsernameAvailable).not.toHaveBeenCalled();
    });

    it.each([
      'user name',
      'user-name',
      'usérname',
      'user@email',
      'user!',
      'user/name',
    ])(
      'should not check a username containing invalid characters: %s',
      async (username) => {
        const control = createControl();

        control.setValue(username);

        await vi.advanceTimersByTimeAsync(500);

        expect(control.hasError('pattern')).toBe(true);
        expect(isUsernameAvailable).not.toHaveBeenCalled();
      },
    );

    it.each([
      'abc',
      'a'.repeat(30),
      'User123',
      'user_name',
      'user.name',
      'User_123.test',
    ])(
      'should check a valid username: %s',
      async (username) => {
        const control = createControl();

        control.setValue(username);

        await vi.advanceTimersByTimeAsync(500);

        expect(isUsernameAvailable).toHaveBeenCalledOnce();
        expect(isUsernameAvailable).toHaveBeenCalledWith(
          username,
        );
        expect(control.valid).toBe(true);
      },
    );
  });

  describe('Debounce and pending state', () => {
    it('should set the control to pending during validation', () => {
      const control = createControl();

      control.setValue('testuser');

      expect(control.pending).toBe(true);
      expect(control.valid).toBe(false);
    });

    it('should not call the service before 500 ms', async () => {
      const control = createControl();

      control.setValue('testuser');

      await vi.advanceTimersByTimeAsync(499);

      expect(isUsernameAvailable).not.toHaveBeenCalled();
      expect(control.pending).toBe(true);
    });

    it('should call the service after exactly 500 ms', async () => {
      const control = createControl();

      control.setValue('testuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(isUsernameAvailable).toHaveBeenCalledOnce();
      expect(isUsernameAvailable).toHaveBeenCalledWith(
        'testuser',
      );
      expect(control.pending).toBe(false);
    });

    it('should wait for the service response', async () => {
      const response = new Subject<{ available: boolean }>();

      isUsernameAvailable.mockReturnValue(response);

      const control = createControl();

      control.setValue('testuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.pending).toBe(true);

      response.next({ available: true });
      response.complete();

      expect(control.pending).toBe(false);
      expect(control.valid).toBe(true);
    });
  });

  describe('Username availability', () => {
    it('should accept an available username', async () => {
      isUsernameAvailable.mockReturnValue(
        of({ available: true }),
      );

      const control = createControl();

      control.setValue('availableuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.valid).toBe(true);
      expect(control.errors).toBeNull();
    });

    it('should reject an unavailable username', async () => {
      isUsernameAvailable.mockReturnValue(
        of({ available: false }),
      );

      const control = createControl();

      control.setValue('takenuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.invalid).toBe(true);
      expect(control.errors).toEqual({
        usernameTaken: true,
      });
    });

    it('should preserve the username casing in the request', async () => {
      const control = createControl();

      control.setValue('TestUser');

      await vi.advanceTimersByTimeAsync(500);

      expect(isUsernameAvailable).toHaveBeenCalledWith(
        'TestUser',
      );
    });

    it('should clear the unavailable error after correcting the username', async () => {
      isUsernameAvailable
        .mockReturnValueOnce(of({ available: false }))
        .mockReturnValueOnce(of({ available: true }));

      const control = createControl();

      control.setValue('takenuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.hasError('usernameTaken')).toBe(true);

      control.setValue('availableuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.valid).toBe(true);
      expect(control.errors).toBeNull();
    });
  });

  describe('Error handling', () => {
    it('should handle service errors', async () => {
      isUsernameAvailable.mockReturnValue(
        throwError(() => new Error('Network error')),
      );

      const control = createControl();

      control.setValue('testuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.invalid).toBe(true);
      expect(control.pending).toBe(false);
      expect(control.errors).toEqual({
        usernameCheckFailed: true,
      });
    });

    it('should distinguish service errors from unavailable usernames', async () => {
      isUsernameAvailable.mockReturnValue(
        throwError(() => new Error('Server error')),
      );

      const control = createControl();

      control.setValue('testuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.hasError('usernameCheckFailed')).toBe(true);
      expect(control.hasError('usernameTaken')).toBe(false);
    });

    it('should recover after a failed availability check', async () => {
      isUsernameAvailable
        .mockReturnValueOnce(
          throwError(() => new Error('Network error')),
        )
        .mockReturnValueOnce(of({ available: true }));

      const control = createControl();

      control.setValue('firstuser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.hasError('usernameCheckFailed')).toBe(true);

      control.setValue('seconduser');

      await vi.advanceTimersByTimeAsync(500);

      expect(control.valid).toBe(true);
      expect(control.errors).toBeNull();
    });
  });

  describe('Cancellation of obsolete checks', () => {
    it('should only check the latest username during rapid typing', async () => {
      const control = createControl();

      control.setValue('use');

      await vi.advanceTimersByTimeAsync(200);

      control.setValue('user');

      await vi.advanceTimersByTimeAsync(200);

      control.setValue('username');

      await vi.advanceTimersByTimeAsync(499);

      expect(isUsernameAvailable).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);

      expect(isUsernameAvailable).toHaveBeenCalledOnce();
      expect(isUsernameAvailable).toHaveBeenCalledWith(
        'username',
      );
      expect(control.valid).toBe(true);
    });

    it('should cancel a scheduled check when the username is cleared', async () => {
      const control = createControl();

      control.setValue('testuser');

      await vi.advanceTimersByTimeAsync(200);

      control.setValue('');

      await vi.advanceTimersByTimeAsync(500);

      expect(isUsernameAvailable).not.toHaveBeenCalled();
      expect(control.hasError('required')).toBe(true);
      expect(control.pending).toBe(false);
    });

    it('should cancel a scheduled check when the username becomes invalid', async () => {
      const control = createControl();

      control.setValue('testuser');

      await vi.advanceTimersByTimeAsync(200);

      control.setValue('test user');

      await vi.advanceTimersByTimeAsync(500);

      expect(isUsernameAvailable).not.toHaveBeenCalled();
      expect(control.hasError('pattern')).toBe(true);
      expect(control.pending).toBe(false);
    });

    it('should ignore responses from obsolete requests', async () => {
      const firstResponse = new Subject<{
        available: boolean;
      }>();

      const secondResponse = new Subject<{
        available: boolean;
      }>();

      isUsernameAvailable
        .mockReturnValueOnce(firstResponse)
        .mockReturnValueOnce(secondResponse);

      const control = createControl();

      control.setValue('firstuser');

      await vi.advanceTimersByTimeAsync(500);

      control.setValue('seconduser');

      await vi.advanceTimersByTimeAsync(500);

      expect(isUsernameAvailable).toHaveBeenCalledTimes(2);

      secondResponse.next({ available: true });
      secondResponse.complete();

      expect(control.valid).toBe(true);

      firstResponse.next({ available: false });
      firstResponse.complete();

      expect(control.valid).toBe(true);
      expect(control.errors).toBeNull();
    });
  });
});