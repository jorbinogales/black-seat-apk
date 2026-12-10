import { clearTokens, request, storeTokens } from './client';
import { readRefreshToken } from './tokenStore';
import type { AuthSession, RegisterInput, UpdateMeInput, User } from './types';

async function open(path: string, body: unknown): Promise<User> {
  const { user, tokens } = await request<AuthSession>(path, { method: 'POST', body });
  await storeTokens(tokens);
  return user;
}

export const register = (input: RegisterInput) => open('/auth/register', input);
export const login = (email: string, password: string) => open('/auth/login', { email, password });
/**
 * "Continuar con Google". Simulated for now: the demo API answers with a test Google account.
 * TODO(api): get a Google ID token (Google Identity Services on web, Credential Manager on Android) and send it to a real POST /auth/google.
 */
export const loginWithGoogle = () => open('/auth/google', { idToken: 'simulated' });
export const getMe = () => request<User>('/users/me', { auth: true });
export const updateMe = (patch: UpdateMeInput) => request<User>('/users/me', { method: 'PATCH', body: patch, auth: true });

/** Best-effort server revoke, then always forget the session locally. */
export async function logout(): Promise<void> {
  const refreshToken = await readRefreshToken();
  try {
    if (refreshToken) await request<null>('/auth/logout', { method: 'POST', body: { refreshToken } });
  } catch {
    /* offline or already revoked: the local session still ends */
  } finally {
    await clearTokens();
  }
}
