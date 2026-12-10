import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import type { User } from '../api/types';
import { Button } from '../components/actions/Button/Button';
import { InlineAlert } from '../components/feedback/InlineAlert/InlineAlert';
import { TopBar } from '../components/navigation/TopBar/TopBar';
import { useT } from '../i18n/locale';
import { SignInScreen, type SignInScreenProps } from '../screens/access/SignInScreen/SignInScreen';
import { SignUpScreen, type SignUpScreenProps } from '../screens/access/SignUpScreen/SignUpScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen/ProfileScreen';
import { YourProfileScreen, type YourProfileScreenProps } from '../screens/profile/YourProfileScreen/YourProfileScreen';
import { ScreenBody, ScreenRoot } from '../screens/profile/ui';
import { ScreenSkeleton } from './ScreenSkeleton';
import { alertFor, apiMessages, fieldErrorsFor } from './apiMessages';
import { useNav } from './nav';
import { useSession } from './session';

/*
 * Route-level wrappers: they connect the presentational screens to the session and the API.
 * The screens keep their own props/mocks, so Storybook is unaffected.
 */

const fullName = (u: User) => `${u.firstName} ${u.lastName}`.trim();

/** "Ana María Pérez" -> first "Ana", last "María Pérez". Null when there is no last name. */
export function splitName(full: string): { firstName: string; lastName: string } | null {
  const [firstName, ...rest] = full.trim().split(/\s+/);
  const lastName = rest.join(' ');
  return firstName && lastName ? { firstName, lastName } : null;
}

/** "Continuar con Google" on both sign-in and sign-up: one tap, then Inicio. */
function useGoogle(setState: (s: { alert?: { title?: string; message: string } }) => void) {
  const t = useT(apiMessages);
  const nav = useNav();
  const { signInWithGoogle } = useSession();
  return useCallback(async () => {
    setState({});
    try {
      await signInWithGoogle();
      nav.reset('home');
    } catch (e) {
      setState({ alert: alertFor(e, t) });
    }
  }, [signInWithGoogle, nav, t, setState]);
}

export function SignInRoute() {
  const t = useT(apiMessages);
  const nav = useNav();
  const { signIn } = useSession();
  const [state, setState] = useState<Pick<SignInScreenProps, 'credentialsError' | 'alert'>>({});

  const onSubmit = useCallback<NonNullable<SignInScreenProps['onSubmit']>>(
    async ({ email, password }) => {
      setState({});
      try {
        await signIn(email, password);
        nav.reset('home');
      } catch (e) {
        if (e instanceof ApiError && e.statusCode === 401) setState({ credentialsError: true });
        else setState({ alert: alertFor(e, t) });
      }
    },
    [signIn, nav, t],
  );
  const onGoogle = useGoogle(setState);
  return <SignInScreen onSubmit={onSubmit} onGoogle={onGoogle} {...state} />;
}

export function SignUpRoute() {
  const t = useT(apiMessages);
  const nav = useNav();
  const { signUp } = useSession();
  const [state, setState] = useState<Pick<SignUpScreenProps, 'fieldErrors' | 'alert'>>({});

  const onSubmit = useCallback<NonNullable<SignUpScreenProps['onSubmit']>>(
    async ({ name, email, password, phone }) => {
      setState({});
      const split = splitName(name);
      if (!split) {
        setState({ fieldErrors: { name: t.nameAndSurname } });
        return;
      }
      try {
        await signUp({ email, password, ...split, ...(phone && { phone }) });
        nav.reset('home');
      } catch (e) {
        if (e instanceof ApiError && e.statusCode === 409) {
          setState({ fieldErrors: { email: t.emailTaken } });
          return;
        }
        const fieldErrors = fieldErrorsFor(e, {
          email: { key: 'email', message: t.emailInvalid },
          password: { key: 'password', message: t.passwordLength },
          firstName: { key: 'name', message: t.nameAndSurname },
          lastName: { key: 'name', message: t.nameAndSurname },
          phone: { key: 'phone', message: t.phoneInvalid },
        });
        setState(Object.keys(fieldErrors).length ? { fieldErrors } : { alert: alertFor(e, t) });
      }
    },
    [signUp, nav, t],
  );
  const onGoogle = useGoogle(setState);
  return <SignUpScreen onSubmit={onSubmit} onGoogle={onGoogle} {...state} />;
}

export function ProfileRoute() {
  const { user, signOut } = useSession();
  return <ProfileScreen account={user ? { name: fullName(user), email: user.email } : undefined} onSignOut={signOut} />;
}

/** Tu perfil: GET /users/me on open (skeleton, error with retry), PATCH on save. */
export function YourProfileRoute() {
  const t = useT(apiMessages);
  const nav = useNav();
  const { user, reload, updateProfile } = useSession();
  const [load, setLoad] = useState<'loading' | 'error' | 'ready'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [save, setSave] = useState<Pick<YourProfileScreenProps, 'alert' | 'fieldErrors'>>({});

  useEffect(() => {
    let alive = true;
    setLoad('loading');
    reload().then(
      () => alive && setLoad('ready'),
      () => alive && setLoad('error'),
    );
    return () => {
      alive = false;
    };
  }, [reload, attempt]);

  const onSave = useCallback<NonNullable<YourProfileScreenProps['onSave']>>(
    async ({ name, phone }) => {
      setSave({});
      const split = splitName(name);
      if (!split) {
        setSave({ fieldErrors: { name: t.nameAndSurname } });
        return false;
      }
      try {
        await updateProfile({ ...split, phone: phone.trim() || null });
        return true;
      } catch (e) {
        const fieldErrors = fieldErrorsFor(e, {
          firstName: { key: 'name', message: t.nameAndSurname },
          lastName: { key: 'name', message: t.nameAndSurname },
          phone: { key: 'phone', message: t.phoneInvalid },
        });
        setSave(Object.keys(fieldErrors).length ? { fieldErrors } : { alert: alertFor(e, t) });
        return false;
      }
    },
    [updateProfile, t],
  );

  if (!user || load === 'loading') return <ScreenSkeleton />;
  if (load === 'error') {
    return (
      <ScreenRoot>
        <TopBar title={t.profileTitle} onBack={nav.back} />
        <ScreenBody>
          <InlineAlert
            severity="error"
            title={t.loadErrorTitle}
            action={
              <Button variant="quiet" size="sm" onClick={() => setAttempt((n) => n + 1)}>
                {t.retry}
              </Button>
            }
          >
            {t.generic}
          </InlineAlert>
        </ScreenBody>
      </ScreenRoot>
    );
  }
  return <YourProfileScreen initial={{ name: fullName(user), phone: user.phone ?? '', email: user.email }} onSave={onSave} emailReadOnly phoneOptional {...save} />;
}
