import { describe, expect, it } from 'vitest';

import { getPasswordStrength } from './password-strength';

describe('getPasswordStrength', () => {
  describe('Score range', () => {
    it.each([
      '',
      'a',
      '12345678',
      'password123',
      'TestPassword2026',
      'Riviere-Lanterne-Citron-47',
    ])(
      'should return a score between 0 and 4 for "%s"',
      (password) => {
        const score = getPasswordStrength(password);

        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(4);
        expect(Number.isInteger(score)).toBe(true);
      },
    );
  });

  describe('Weak passwords', () => {
    it('should return zero for an empty password', () => {
      expect(getPasswordStrength('')).toBe(0);
    });

    it.each([
      'a',
      '123',
      'abc',
    ])(
      'should detect a very short password: %s',
      (password) => {
        expect(getPasswordStrength(password)).toBe(0);
      },
    );

    it.each([
      'password',
      'password123',
      '12345678',
      '123456789',
      'qwerty123',
      'azerty123',
      'motdepasse',
    ])(
      'should detect a common password: %s',
      (password) => {
        expect(getPasswordStrength(password))
          .toBeLessThanOrEqual(1);
      },
    );

    it.each([
      'aaaaaaaa',
      '11111111',
      'abababab',
      'abcabcabc',
    ])(
      'should detect repeated patterns: %s',
      (password) => {
        expect(getPasswordStrength(password))
          .toBeLessThanOrEqual(1);
      },
    );

    it.each([
      'abcdefgh',
      '1234567890',
    ])(
      'should detect predictable sequences: %s',
      (password) => {
        expect(getPasswordStrength(password))
          .toBeLessThanOrEqual(1);
      },
    );
  });

  describe('Strong passwords', () => {
    it.each([
      'x7!Qp9#Lm2@Vr8$Z',
      'Riviere-Lanterne-Citron-47',
      'Volcan-Papillon-Telescope-Nuage',
    ])(
      'should recognize a strong password: %s',
      (password) => {
        expect(getPasswordStrength(password))
          .toBeGreaterThanOrEqual(3);
      },
    );

    it('should rate a strong password higher than a common password', () => {
      const weakScore = getPasswordStrength('12345678');
      const strongScore = getPasswordStrength(
        'x7!Qp9#Lm2@Vr8$Z',
      );

      expect(strongScore).toBeGreaterThan(weakScore);
    });

    it('should recognize a strong passphrase without special characters', () => {
      const score = getPasswordStrength(
        'volcan papillon telescope nuage',
      );

      expect(score).toBeGreaterThanOrEqual(3);
    });

    it('should not consider uppercase letters sufficient for strength', () => {
      expect(getPasswordStrength('PASSWORD'))
        .toBeLessThanOrEqual(1);
    });
  });

  describe('Personal information', () => {
    it('should penalize passwords containing the username', () => {
      const password = 'Zorvanelix';

      const scoreWithoutContext = getPasswordStrength(password);
      const scoreWithContext = getPasswordStrength(
        password,
        ['Zorvanelix'],
      );

      expect(scoreWithContext).toBeLessThan(scoreWithoutContext);
    });

    it('should penalize passwords containing the display name', () => {
      const password = 'Velmoritha';

      const scoreWithoutContext = getPasswordStrength(password);
      const scoreWithContext = getPasswordStrength(
        password,
        ['Velmoritha'],
      );

      expect(scoreWithContext).toBeLessThan(scoreWithoutContext);
    });

    it('should penalize passwords matching the email address', () => {
      const password = 'zorvanelix@example.com';

      const scoreWithoutContext = getPasswordStrength(password);
      const scoreWithContext = getPasswordStrength(
        password,
        ['zorvanelix@example.com'],
      );

      expect(scoreWithContext).toBeLessThan(scoreWithoutContext);
    });

    it('should support multiple personal information values', () => {
      const score = getPasswordStrength(
        'Zorvanelix',
        [
          'Velmoritha',
          'Zorvanelix',
          'zorvanelix@example.com',
        ],
      );

      expect(score).toBeLessThanOrEqual(1);
    });

    it('should handle empty personal information values', () => {
      const password = 'x7!Qp9#Lm2@Vr8$Z';

      expect(
        getPasswordStrength(password, ['', '', '']),
      ).toBe(getPasswordStrength(password));
    });

    it('should not retain personal information between calls', () => {
      const password = 'Zorvanelix';
      const initialScore = getPasswordStrength(password);

      getPasswordStrength(password, ['Zorvanelix']);

      expect(getPasswordStrength(password)).toBe(initialScore);
    });
  });

  describe('Application-specific passwords', () => {
    it('should recognize the application name as predictable', () => {
      expect(getPasswordStrength('SimuLABle'))
        .toBeLessThanOrEqual(1);
    });

    it('should recognize the application name regardless of casing', () => {
      expect(getPasswordStrength('simulable'))
        .toBeLessThanOrEqual(1);
    });
  });

  describe('Special characters', () => {
    it.each([
      'Mot de passe avec espaces',
      'Éléphant-à-la-rivière',
      '🔑🔒Password123',
      '!@#$%^&*()',
      '  password123  ',
    ])(
      'should safely evaluate "%s"',
      (password) => {
        const score = getPasswordStrength(password);

        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(4);
      },
    );
  });

  describe('Consistency', () => {
    it('should return the same score for identical inputs', () => {
      const password = 'TestPassword2026';
      const userInputs = ['testuser'];

      const firstScore = getPasswordStrength(
        password,
        userInputs,
      );

      const secondScore = getPasswordStrength(
        password,
        userInputs,
      );

      expect(firstScore).toBe(secondScore);
    });

    it('should not modify the provided user inputs', () => {
      const userInputs = [
        'Test User',
        'testuser',
        'test@example.com',
      ];

      const originalInputs = [...userInputs];

      getPasswordStrength('TestPassword2026', userInputs);

      expect(userInputs).toEqual(originalInputs);
    });
  });
});