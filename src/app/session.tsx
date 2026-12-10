import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as auth from '../api/auth';
import { refreshSession, setSessionLostHandler } from '../api/client';
import { readRefreshToken } from '../api/tokenStore';
import type { RegisterInput, UpdateMeInput, User } from '../api/types';
import { forgetConfirmValues } from './bookingModel';

export interface Session {
  /** `loading` until the stored refresh token has been tried once. */
  status: 'loading' | 'authenticated' | 'anonymous';
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: RegisterInput) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Re-reads GET /users/me into the session. */
  reload: () => Promise<User>;
  updateProfile: (patch: UpdateMeInput) => Promise<User>;
}

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error('useSession outside SessionProvider');
  return s;
}

/**
 * Owns who is signed in. Start-up: a stored refresh token is exchanged and /users/me loaded; a rejected
 * token (or a refresh failing mid-session) drops to `anonymous`, which the shell turns into the sign-in screen.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Pick<Session, 'status' | 'user'>>({ status: 'loading', user: null });
  const started = useRef(false);

  useEffect(() => {
    setSessionLostHandler(() => setState({ status: 'anonymous', user: null }));
    if (started.current) return; // StrictMode runs effects twice; a second refresh would reuse a rotated token
    started.current = true;
    (async () => {
      try {
        if (!(await readRefreshToken())) return setState({ status: 'anonymous', user: null });
        await refreshSession();
        setState({ status: 'authenticated', user: await auth.getMe() });
      } catch {
        // Rejected token already cleared by the client; a network failure keeps it for the next launch.
        setState({ status: 'anonymous', user: null });
      }
    })();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setState({ status: 'authenticated', user: await auth.login(email, password) });
  }, []);
  const signUp = useCallback(async (input: RegisterInput) => {
    setState({ status: 'authenticated', user: await auth.register(input) });
  }, []);
  const signInWithGoogle = useCallback(async () => {
    setState({ status: 'authenticated', user: await auth.loginWithGoogle() });
  }, []);
  const signOut = useCallback(async () => {
    await auth.logout();
    forgetConfirmValues();
    setState({ status: 'anonymous', user: null });
  }, []);
  const reload = useCallback(async () => {
    const user = await auth.getMe();
    setState((s) => (s.status === 'authenticated' ? { status: 'authenticated', user } : s));
    return user;
  }, []);
  const updateProfile = useCallback(async (patch: UpdateMeInput) => {
    const user = await auth.updateMe(patch);
    setState((s) => (s.status === 'authenticated' ? { status: 'authenticated', user } : s));
    return user;
  }, []);

  const value = useMemo(() => ({ ...state, signIn, signUp, signInWithGoogle, signOut, reload, updateProfile }), [state, signIn, signUp, signInWithGoogle, signOut, reload, updateProfile]);
  return <SessionContext value={value}>{children}</SessionContext>;
}
