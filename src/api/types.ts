/** Wire types of the Black Seat API (verified against /docs-json and live responses). */

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

/** Response envelope shared by every endpoint. */
export interface Envelope<T> {
  status: 'SUCCESS' | 'FAILED' | 'ERROR';
  statusCode: number;
  path: string;
  method: string;
  timestamp: string;
  requestId: string;
  message: string | null;
  data: T | null;
  errors: FieldError[] | null;
}

export interface Tokens {
  accessToken: string;
  /** Seconds. */
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  tokenType: 'Bearer';
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: 'CLIENT' | 'ADMIN';
  status: 'ACTIVE' | 'DISABLED';
  createdAt: string;
}

export interface AuthSession {
  user: User;
  tokens: Tokens;
}

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface UpdateMeInput {
  firstName?: string;
  lastName?: string;
  /** `null` clears it. */
  phone?: string | null;
}
