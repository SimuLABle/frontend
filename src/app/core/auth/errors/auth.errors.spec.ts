import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';

import { getAuthErrorMessage } from '../errors/auth.errors';

describe('getAuthErrorMessage', () => {
  function createError(
    status: number,
    code?: string,
  ): HttpErrorResponse {
    return new HttpErrorResponse({
      status,
      error: code ? { code } : {},
    });
  }

  describe('Common HTTP errors', () => {
    it.each(['signIn', 'signUp'] as const)(
      'should handle network errors during %s',
      (action) => {
        expect(getAuthErrorMessage(createError(0), action)).toBe(
          'Le serveur est actuellement inaccessible.',
        );
      },
    );

    it.each(['signIn', 'signUp'] as const)(
      'should handle rate limiting during %s',
      (action) => {
        expect(getAuthErrorMessage(createError(429), action)).toBe(
          'Trop de tentatives. Veuillez réessayer ultérieurement.',
        );
      },
    );

    it.each([500, 502, 503, 504])(
      'should handle HTTP status %s',
      (status) => {
        expect(getAuthErrorMessage(createError(status), 'signIn')).toBe(
          'Une erreur serveur est survenue. Veuillez réessayer plus tard.',
        );

        expect(getAuthErrorMessage(createError(status), 'signUp')).toBe(
          'Une erreur serveur est survenue. Veuillez réessayer plus tard.',
        );
      },
    );

    it('should prioritize network errors over backend error codes', () => {
      expect(
        getAuthErrorMessage(
          createError(0, 'INVALID_ORIGIN'),
          'signUp',
        ),
      ).toBe('Le serveur est actuellement inaccessible.');
    });

    it('should prioritize rate limiting over backend error codes', () => {
      expect(
        getAuthErrorMessage(
          createError(429, 'INVALID_PASSWORD'),
          'signIn',
        ),
      ).toBe(
        'Trop de tentatives. Veuillez réessayer ultérieurement.',
      );
    });
  });

  describe('Common authentication errors', () => {
    it.each(['BANNED_USER', 'USER_BANNED'])(
      'should handle suspended accounts: %s',
      (code) => {
        expect(
          getAuthErrorMessage(createError(403, code), 'signIn'),
        ).toBe('Votre compte est suspendu.');
      },
    );

    it('should handle temporarily locked accounts', () => {
      expect(
        getAuthErrorMessage(
          createError(403, 'ACCOUNT_TEMPORARILY_LOCKED'),
          'signIn',
        ),
      ).toBe('Votre compte est temporairement verrouillé.');
    });

    it('should handle unverified email addresses', () => {
      expect(
        getAuthErrorMessage(
          createError(403, 'EMAIL_NOT_VERIFIED'),
          'signIn',
        ),
      ).toBe('Veuillez vérifier votre adresse email.');
    });

    it.each(['RATE_LIMIT_EXCEEDED', 'TOO_MANY_ATTEMPTS'])(
      'should handle rate limit error codes: %s',
      (code) => {
        expect(
          getAuthErrorMessage(createError(403, code), 'signIn'),
        ).toBe(
          'Trop de tentatives. Veuillez réessayer ultérieurement.',
        );
      },
    );

    it.each(['INVALID_ORIGIN', 'MISSING_OR_NULL_ORIGIN'])(
      'should handle origin errors: %s',
      (code) => {
        expect(
          getAuthErrorMessage(createError(403, code), 'signIn'),
        ).toBe(
          'Une erreur de configuration empêche cette opération.',
        );
      },
    );

    it.each([
      'FAILED_TO_CREATE_SESSION',
      'COULD_NOT_CREATE_SESSION',
      'UNABLE_TO_CREATE_SESSION',
    ])(
      'should handle session creation errors: %s',
      (code) => {
        expect(
          getAuthErrorMessage(createError(500, code), 'signIn'),
        ).toBe('Impossible de créer votre session.');
      },
    );

    it('should handle session retrieval errors', () => {
      expect(
        getAuthErrorMessage(
          createError(500, 'FAILED_TO_GET_SESSION'),
          'signIn',
        ),
      ).toBe('Impossible de récupérer votre session.');
    });

    it('should handle internal server error codes', () => {
      expect(
        getAuthErrorMessage(
          createError(500, 'INTERNAL_SERVER_ERROR'),
          'signUp',
        ),
      ).toBe(
        'Une erreur serveur est survenue. Veuillez réessayer plus tard.',
      );
    });
  });

  describe('Sign-in errors', () => {
    it.each([
      'INVALID_EMAIL_OR_PASSWORD',
      'INVALID_USERNAME_OR_PASSWORD',
      'INVALID_PASSWORD',
      'INVALID_EMAIL',
      'INVALID_USERNAME',
      'USER_NOT_FOUND',
      'ACCOUNT_NOT_FOUND',
      'CREDENTIAL_ACCOUNT_NOT_FOUND',
      'AUTHENTICATION_FAILED',
    ])(
      'should return a generic credentials error for %s',
      (code) => {
        expect(
          getAuthErrorMessage(createError(400, code), 'signIn'),
        ).toBe('Identifiant ou mot de passe incorrect.');
      },
    );

    it('should handle unauthorized requests without an error code', () => {
      expect(
        getAuthErrorMessage(createError(401), 'signIn'),
      ).toBe('Identifiant ou mot de passe incorrect.');
    });

    it('should handle unknown error codes', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'UNKNOWN_ERROR'),
          'signIn',
        ),
      ).toBe('Impossible de se connecter. Veuillez réessayer.');
    });

    it('should handle errors without an error code', () => {
      expect(
        getAuthErrorMessage(createError(403), 'signIn'),
      ).toBe('Impossible de se connecter. Veuillez réessayer.');
    });
  });

  describe('Sign-up errors', () => {
    it('should handle an already registered email', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL'),
          'signUp',
        ),
      ).toBe('Un compte existe déjà avec cette adresse email.');
    });

    it('should handle an already existing user', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'USER_ALREADY_EXISTS'),
          'signUp',
        ),
      ).toBe('Un compte existe déjà avec ces informations.');
    });

    it('should handle an unavailable username', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'USERNAME_IS_ALREADY_TAKEN'),
          'signUp',
        ),
      ).toBe("Ce nom d'utilisateur est déjà utilisé.");
    });

    it('should handle invalid username characters', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'INVALID_USERNAME'),
          'signUp',
        ),
      ).toBe(
        "Le nom d'utilisateur contient des caractères non autorisés.",
      );
    });

    it('should handle usernames that are too short', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'USERNAME_TOO_SHORT'),
          'signUp',
        ),
      ).toBe(
        "Le nom d'utilisateur doit contenir au moins 3 caractères.",
      );
    });

    it('should handle usernames that are too long', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'USERNAME_TOO_LONG'),
          'signUp',
        ),
      ).toBe(
        "Le nom d'utilisateur doit contenir au maximum 30 caractères.",
      );
    });

    it('should handle validation errors', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'VALIDATION_ERROR'),
          'signUp',
        ),
      ).toBe('Certaines informations saisies sont invalides.');
    });

    it('should handle unknown error codes', () => {
      expect(
        getAuthErrorMessage(
          createError(400, 'UNKNOWN_ERROR'),
          'signUp',
        ),
      ).toBe(
        'Impossible de créer le compte. Vérifiez les informations saisies.',
      );
    });

    it('should handle errors without an error code', () => {
      expect(
        getAuthErrorMessage(createError(400), 'signUp'),
      ).toBe(
        'Impossible de créer le compte. Vérifiez les informations saisies.',
      );
    });
  });

  describe('Unexpected error formats', () => {
    it.each([
      null,
      undefined,
      '',
      'Unexpected error',
      {},
      { code: null },
      { code: 123 },
      { code: {} },
      { code: 'toString' },
      { code: 'constructor' },
      { code: '__proto__' },
    ])(
      'should safely handle unexpected error bodies: %j',
      (error) => {
        const response = new HttpErrorResponse({
          status: 400,
          error,
        });

        expect(getAuthErrorMessage(response, 'signIn')).toBe(
          'Impossible de se connecter. Veuillez réessayer.',
        );

        expect(getAuthErrorMessage(response, 'signUp')).toBe(
          'Impossible de créer le compte. Vérifiez les informations saisies.',
        );
      },
    );
  });

  describe('Context-specific errors', () => {
    it('should handle invalid usernames differently during sign-in and sign-up', () => {
      const error = createError(400, 'INVALID_USERNAME');

      expect(getAuthErrorMessage(error, 'signIn')).toBe(
        'Identifiant ou mot de passe incorrect.',
      );

      expect(getAuthErrorMessage(error, 'signUp')).toBe(
        "Le nom d'utilisateur contient des caractères non autorisés.",
      );
    });
  });
});