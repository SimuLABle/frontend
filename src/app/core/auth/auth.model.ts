export type AuthRole = 'user' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role?: string | null;
  username?: string | null;
  displayUsername?: string | null;
  banned?: boolean | null;
}

export interface AuthSession {
  user: AuthUser;
  session: {
    id: string;
    userId: string;
    expiresAt: string;
  };
}