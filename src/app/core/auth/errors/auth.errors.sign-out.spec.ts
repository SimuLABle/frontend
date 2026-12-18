import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';

import { getAuthErrorMessage } from './auth.errors';

const FALLBACK = 'Impossible de vous déconnecter. Veuillez réessayer.';
const NETWORK_ERROR = 'Le serveur est actuellement inaccessible.';
const SERVER_ERROR = 'Une erreur serveur est survenue. Veuillez réessayer plus tard.';
const RATE_LIMIT_ERROR = 'Trop de tentatives. Veuillez réessayer ultérieurement.';
const ORIGIN_ERROR = 'Une erreur de configuration empêche cette opération.';

function createError(
  status: number,
  error: unknown = null,
): HttpErrorResponse {
  return new HttpErrorResponse({
    status,
    statusText: 'Request failed',
    error,
  });
}

describe('getAuthErrorMessage: signOut', () => {
  it('should handle network failures', () => {
    expect(getAuthErrorMessage(createError(0), 'signOut'))
      .toBe(NETWORK_ERROR);
  });

  it('should handle rate limiting', () => {
    expect(getAuthErrorMessage(createError(429), 'signOut'))
      .toBe(RATE_LIMIT_ERROR);
  });

  it.each([500, 502, 503, 504])(
    'should handle server errors with status %s',
    (status) => {
      expect(getAuthErrorMessage(createError(status), 'signOut'))
        .toBe(SERVER_ERROR);
    },
  );

  it.each([400, 401, 403, 404, 405, 409, 422])(
    'should use the sign-out fallback for HTTP status %s',
    (status) => {
      expect(getAuthErrorMessage(createError(status), 'signOut'))
        .toBe(FALLBACK);
    },
  );

  it.each(['INVALID_ORIGIN', 'MISSING_OR_NULL_ORIGIN'])(
    'should handle the common error %s',
    (code) => {
      expect(getAuthErrorMessage(createError(403, { code }), 'signOut'))
        .toBe(ORIGIN_ERROR);
    },
  );

  it.each(['RATE_LIMIT_EXCEEDED', 'TOO_MANY_ATTEMPTS'])(
    'should handle the common rate limit code %s',
    (code) => {
      expect(getAuthErrorMessage(createError(400, { code }), 'signOut'))
        .toBe(RATE_LIMIT_ERROR);
    },
  );

  it('should handle an internal server error code', () => {
    const error = createError(400, { code: 'INTERNAL_SERVER_ERROR' });

    expect(getAuthErrorMessage(error, 'signOut')).toBe(SERVER_ERROR);
  });

  it.each([
    'INVALID_EMAIL_OR_PASSWORD',
    'INVALID_USERNAME_OR_PASSWORD',
    'USERNAME_IS_ALREADY_TAKEN',
    'USER_ALREADY_EXISTS',
    'PASSWORD_TOO_SHORT',
  ])('should not use messages specific to other actions: %s', (code) => {
    expect(getAuthErrorMessage(createError(400, { code }), 'signOut'))
      .toBe(FALLBACK);
  });

  it.each([
    null,
    {},
    { code: undefined },
    { code: null },
    { code: 123 },
    { code: 'UNKNOWN_ERROR' },
    { code: 'toString' },
    { code: '__proto__' },
    'Unexpected response',
  ])('should safely handle unrecognized response bodies: %j', (body) => {
    expect(getAuthErrorMessage(createError(400, body), 'signOut'))
      .toBe(FALLBACK);
  });

  it('should prioritize the network error over a backend code', () => {
    const error = createError(0, { code: 'INVALID_ORIGIN' });

    expect(getAuthErrorMessage(error, 'signOut')).toBe(NETWORK_ERROR);
  });

  it('should prioritize HTTP 429 over a backend code', () => {
    const error = createError(429, { code: 'INVALID_ORIGIN' });

    expect(getAuthErrorMessage(error, 'signOut')).toBe(RATE_LIMIT_ERROR);
  });

  it('should not display raw backend error messages', () => {
    const error = createError(400, {
      code: 'UNKNOWN_ERROR',
      message: 'Unexpected internal database information',
    });

    expect(getAuthErrorMessage(error, 'signOut')).toBe(FALLBACK);
  });
});
