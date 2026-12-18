import { HttpErrorResponse } from '@angular/common/http';

export type AuthAction = 'signIn' | 'signUp' | 'signOut';

const COMMON_ERRORS: Readonly<Record<string, string>> = {
  BANNED_USER: 'Votre compte est suspendu.',
  USER_BANNED: 'Votre compte est suspendu.',

  ACCOUNT_TEMPORARILY_LOCKED:
    'Votre compte est temporairement verrouillé.',

  EMAIL_NOT_VERIFIED:
    'Veuillez vérifier votre adresse email.',

  RATE_LIMIT_EXCEEDED:
    'Trop de tentatives. Veuillez réessayer ultérieurement.',

  TOO_MANY_ATTEMPTS:
    'Trop de tentatives. Veuillez réessayer ultérieurement.',

  INVALID_ORIGIN:
    'Une erreur de configuration empêche cette opération.',

  MISSING_OR_NULL_ORIGIN:
    'Une erreur de configuration empêche cette opération.',

  FAILED_TO_CREATE_SESSION:
    'Impossible de créer votre session.',

  COULD_NOT_CREATE_SESSION:
    'Impossible de créer votre session.',

  UNABLE_TO_CREATE_SESSION:
    'Impossible de créer votre session.',

  FAILED_TO_GET_SESSION:
    'Impossible de récupérer votre session.',

  INTERNAL_SERVER_ERROR:
    'Une erreur serveur est survenue. Veuillez réessayer plus tard.',
};

const SIGN_IN_ERRORS: Readonly<Record<string, string>> = {
  INVALID_EMAIL_OR_PASSWORD:
    'Identifiant ou mot de passe incorrect.',

  INVALID_USERNAME_OR_PASSWORD:
    'Identifiant ou mot de passe incorrect.',

  INVALID_PASSWORD:
    'Identifiant ou mot de passe incorrect.',

  INVALID_EMAIL:
    'Identifiant ou mot de passe incorrect.',

  INVALID_USERNAME:
    'Identifiant ou mot de passe incorrect.',

  USER_NOT_FOUND:
    'Identifiant ou mot de passe incorrect.',

  ACCOUNT_NOT_FOUND:
    'Identifiant ou mot de passe incorrect.',

  CREDENTIAL_ACCOUNT_NOT_FOUND:
    'Identifiant ou mot de passe incorrect.',

  AUTHENTICATION_FAILED:
    'Identifiant ou mot de passe incorrect.',
};

const SIGN_UP_ERRORS: Readonly<Record<string, string>> = {
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    'Un compte existe déjà avec cette adresse email.',

  USER_ALREADY_EXISTS:
    'Un compte existe déjà avec ces informations.',

  USERNAME_IS_ALREADY_TAKEN:
    "Ce nom d'utilisateur est déjà utilisé.",

  INVALID_USERNAME:
    "Le nom d'utilisateur contient des caractères non autorisés.",

  USERNAME_TOO_SHORT:
    "Le nom d'utilisateur doit contenir au moins 3 caractères.",

  USERNAME_TOO_LONG:
    "Le nom d'utilisateur doit contenir au maximum 30 caractères.",

  INVALID_DISPLAY_USERNAME:
    "Le nom d'utilisateur affiché est invalide.",

  INVALID_NAME_LENGTH:
    "La longueur du nom d'affichage est invalide.",

  INVALID_EMAIL:
    'Saisissez une adresse email valide.',

  INVALID_EMAIL_FORMAT:
    'Saisissez une adresse email valide.',

  PASSWORD_TOO_SHORT:
    'Le mot de passe doit contenir au moins 8 caractères.',

  PASSWORD_TOO_LONG:
    'Le mot de passe est trop long.',

  INVALID_PASSWORD:
    'Le mot de passe est invalide.',

  VALIDATION_ERROR:
    'Certaines informations saisies sont invalides.',

  EMAIL_PASSWORD_SIGN_UP_DISABLED:
    'Les inscriptions sont actuellement désactivées.',

  FAILED_TO_CREATE_USER:
    'Impossible de créer le compte.',
};

export function getAuthErrorMessage(
  error: HttpErrorResponse,
  action: AuthAction,
): string {
  if (error.status === 0) {
    return 'Le serveur est actuellement inaccessible.';
  }

  if (error.status === 429) {
    return 'Trop de tentatives. Veuillez réessayer ultérieurement.';
  }

  const code: unknown = error.error?.code;

  if (typeof code === 'string') {
    const specificErrors =
      action === 'signIn'
        ? SIGN_IN_ERRORS
        : action === 'signUp'
          ? SIGN_UP_ERRORS
          : undefined;

    if (specificErrors && Object.hasOwn(specificErrors, code)) {
      return specificErrors[code];
    }

    if (Object.hasOwn(COMMON_ERRORS, code)) {
      return COMMON_ERRORS[code];
    }
  }

  if (error.status >= 500) {
    return 'Une erreur serveur est survenue. Veuillez réessayer plus tard.';
  }

  switch (action) {
    case 'signIn':
      if (error.status === 401) {
        return 'Identifiant ou mot de passe incorrect.';
      }

      return 'Impossible de se connecter. Veuillez réessayer.';

    case 'signUp':
      return "Impossible de créer le compte. Vérifiez les informations saisies.";

    case 'signOut':
      return 'Impossible de vous déconnecter. Veuillez réessayer.';
  }
}