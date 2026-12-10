import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '../../../components/actions/Button/Button';
import { Link } from '../../../components/actions/Link/Link';
import { EmailField } from '../../../components/fields/EmailField/EmailField';
import { PasswordField } from '../../../components/fields/PasswordField/PasswordField';
import { PhoneField } from '../../../components/fields/PhoneField/PhoneField';
import { TextField } from '../../../components/fields/TextField/TextField';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { useNav } from '../../../app/nav';
import { useT } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { AuthHeading, GoogleSignIn, isEmail, ScreenBody, ScreenRoot } from '../shared/AccessParts';

const messages = {
  es: {
    title: 'Crea tu cuenta',
    name: 'Nombre completo',
    password: 'Contraseña',
    passwordHint: 'Mínimo 10 caracteres.',
    phoneHint: 'Opcional. Para avisarte de tu reserva.',
    terms: 'Al crear tu cuenta aceptas la',
    privacyLink: 'Política de privacidad',
    submit: 'Crear cuenta',
    haveAccount: '¿Ya tienes cuenta?',
    signIn: 'Inicia sesión',
    nameRequired: 'Escribe tu nombre.',
    emailInvalid: 'Escribe un correo válido, por ejemplo nombre@correo.com.',
    passwordShort: 'La contraseña necesita al menos 10 caracteres.',
  },
  en: {
    title: 'Create your account',
    name: 'Full name',
    password: 'Password',
    passwordHint: 'At least 10 characters.',
    phoneHint: 'Optional. To keep you posted about your booking.',
    terms: 'By creating your account you accept the',
    privacyLink: 'Privacy policy',
    submit: 'Create account',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
    nameRequired: 'Enter your name.',
    emailInvalid: 'Enter a valid email, for example name@email.com.',
    passwordShort: 'Your password needs at least 10 characters.',
  },
};

export interface SignUpScreenProps {
  /** Real submit (app layer). Without it the screen simulates the flow so its stories stay self-contained. */
  onSubmit?: (values: { name: string; email: string; password: string; phone: string }) => void | Promise<void>;
  /** Server-side rejections to show on the fields (duplicate email, name without surname...). */
  fieldErrors?: Partial<Record<'name' | 'email' | 'password' | 'phone', string>>;
  /** Failure that is not about one field (rate limit, offline...), shown above the form. */
  alert?: { title?: string; message: string };
  defaultName?: string;
  defaultEmail?: string;
  defaultPassword?: string;
  initialSubmitted?: boolean;
  loading?: boolean;
  onSignIn?: () => void;
  /** "Continuar con Google" (app layer). Without it the screen simulates it, like the form. */
  onGoogle?: () => void | Promise<void>;
}

/** Create account: name, email, password and an optional phone. One screen, then straight to Inicio. */
export function SignUpScreen({ onSubmit, fieldErrors, alert, defaultName = '', defaultEmail = '', defaultPassword = '', initialSubmitted = false, loading = false, onSignIn, onGoogle }: SignUpScreenProps) {
  const t = useT(messages);
  const nav = useNav();
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [phone, setPhone] = useState('');
  const [submitted, setSubmitted] = useState(initialSubmitted);
  const [busy, setBusy] = useState(loading);
  const [googleBusy, setGoogleBusy] = useState(false);
  const google = () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    if (onGoogle) return void Promise.resolve(onGoogle()).finally(() => setGoogleBusy(false));
    timer.current = window.setTimeout(() => nav.reset('home'), 800);
  };
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const errors = {
    name: (submitted && !name.trim() ? t.nameRequired : undefined) ?? fieldErrors?.name,
    email: (submitted && !isEmail(email) ? t.emailInvalid : undefined) ?? fieldErrors?.email,
    password: (submitted && password.length < 10 ? t.passwordShort : undefined) ?? fieldErrors?.password,
    phone: fieldErrors?.phone,
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (busy || !name.trim() || !isEmail(email) || password.length < 10) return;
    setBusy(true);
    if (onSubmit) {
      Promise.resolve(onSubmit({ name: name.trim(), email: email.trim(), password, phone: phone.trim() })).finally(() => setBusy(false));
      return;
    }
    timer.current = window.setTimeout(() => {
      setBusy(false);
      nav.reset('home');
    }, 1200);
  };

  return (
    <ScreenRoot>
      <ScreenBody noTopBar sx={{ gap: 7 }}>
        <AuthHeading title={t.title} />
        <Box component="form" noValidate onSubmit={submit} sx={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {alert && (
            <InlineAlert severity="error" title={alert.title}>
              {alert.message}
            </InlineAlert>
          )}
          <TextField label={t.name} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} autoComplete="name" />
          <EmailField value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          <PasswordField label={t.password} purpose="new" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} helperText={t.passwordHint} />
          <PhoneField optional value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} helperText={t.phoneHint} />
          <Typography variant="body2" sx={{ color: bs.text.secondary }}>
            {t.terms}{' '}
            <Link size="sm" onClick={() => nav.go('privacy-policy')}>
              {t.privacyLink}
            </Link>
            .
          </Typography>
          <Button type="submit" fullWidth loading={busy}>
            {t.submit}
          </Button>
        </Box>
        <GoogleSignIn onSelect={google} loading={googleBusy} />
        <Typography variant="body2" sx={{ textAlign: 'center', color: bs.text.secondary, mt: 'auto' }}>
          {t.haveAccount}{' '}
          <Link size="sm" onClick={onSignIn ?? (() => nav.go('sign-in'))}>
            {t.signIn}
          </Link>
        </Typography>
      </ScreenBody>
    </ScreenRoot>
  );
}
