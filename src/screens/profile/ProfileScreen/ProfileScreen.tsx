import HelpOutlineRounded from '@mui/icons-material/HelpOutlineRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, useState, type ReactNode } from 'react';
import { useNav } from '../../../app/nav';
import { supportHref, useSettings } from '../../../app/settings';
import { Button } from '../../../components/actions/Button/Button';
import { InitialsAvatar } from '../../../components/data-display/InitialsAvatar/InitialsAvatar';
import { ToastProvider, useToast } from '../../../components/feedback/Toast/Toast';
import { ListGroup, ListRow } from '../../../components/layout/ListRow/ListRow';
import { BottomNav } from '../../../components/navigation/BottomNav/BottomNav';
import { TopBar } from '../../../components/navigation/TopBar/TopBar';
import { BottomSheet } from '../../../components/overlays/BottomSheet/BottomSheet';
import type { AppearanceMode } from '../../../components/preferences/AppearanceSelect/AppearanceSelect';
import { RadioGroup } from '../../../components/selection/Radio/Radio';
import { visuallyHidden } from '../../../theme/a11y';
import { LocaleProvider, useLocale, useT, type Locale } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { layout } from '../../../theme/tokens';
import { user } from '../data';
import { ScreenRoot } from '../ui';

const messages = {
  es: {
    title: 'Perfil',
    yourProfile: 'Tu perfil',
    prefs: 'Preferencias',
    language: 'Idioma',
    spanish: 'Español',
    english: 'English',
    phoneTheme: 'Tema del teléfono',
    appearance: 'Apariencia',
    light: 'Claro',
    dark: 'Oscuro',
    support: 'Ayuda y legal',
    help: 'Ayuda por WhatsApp',
    privacy: 'Política de privacidad',
    logout: 'Cerrar sesión',
    sheetTitle: '¿Cerrar sesión?',
    sheetBody: 'Tus reservas seguirán guardadas en tu cuenta. Podrás volver a entrar cuando quieras.',
    confirm: 'Sí, cerrar sesión',
    cancel: 'Cancelar',
    done: 'Cerraste sesión',
  },
  en: {
    title: 'Profile',
    yourProfile: 'Your profile',
    prefs: 'Preferences',
    language: 'Language',
    spanish: 'Español',
    english: 'English',
    phoneTheme: 'Phone theme',
    appearance: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    support: 'Help and legal',
    help: 'Help on WhatsApp',
    privacy: 'Privacy policy',
    logout: 'Log out',
    sheetTitle: 'Log out?',
    sheetBody: 'Your bookings stay saved in your account. You can sign back in any time.',
    confirm: 'Yes, log out',
    cancel: 'Cancel',
    done: 'You are logged out',
  },
};

export interface ProfileScreenProps {
  /** Signed-in person (app layer). Falls back to the demo user in Storybook. */
  account?: { name: string; email: string };
  /** Real sign-out (app layer). The app shell then takes the person to sign-in; without it the screen just goes to Welcome. */
  onSignOut?: () => void | Promise<void>;
  /** Opens the logout confirmation sheet on mount (story 14). */
  signOutOpen?: boolean;
  /** WhatsApp link of "Ayuda". Defaults to the app's VITE_SUPPORT_WHATSAPP; `null` hides the row. */
  helpHref?: string | null;
  /** Storybook only: initial appearance of the local (non-app) state. */
  defaultAppearance?: AppearanceMode;
}

function GroupLabel({ children }: { children: string }) {
  return (
    <Typography variant="label" component="h2" sx={{ color: bs.text.secondary, px: `${layout.gutter.mobile}px`, pt: 5, pb: 2 }}>
      {children}
    </Typography>
  );
}

/** One preference question: a radio group in its own row. */
function PrefRow({ children }: { children: ReactNode }) {
  return (
    <Box component="li" sx={{ listStyle: 'none', px: `${layout.gutter.mobile}px`, pt: 2, pb: 3 }}>
      {children}
    </Box>
  );
}

function ProfileContent({ signOutOpen, account = user, onSignOut, onLocaleChange, helpHref, defaultAppearance = 'system' }: ProfileScreenProps & { onLocaleChange: (l: Locale) => void }) {
  const t = useT(messages);
  const locale = useLocale();
  const toast = useToast();
  const nav = useNav();
  const settings = useSettings();
  // In the app the selectors drive the app-level settings; in Storybook they stay local to the screen.
  const inApp = Boolean(nav.route.name);
  const [localAppearance, setLocalAppearance] = useState<AppearanceMode>(defaultAppearance);
  const appearance = inApp ? settings.mode : localAppearance;
  const setAppearance = inApp ? settings.setMode : setLocalAppearance;
  const [sheet, setSheet] = useState(Boolean(signOutOpen));
  const [signingOut, setSigningOut] = useState(false);
  const icon = { color: 'inherit' } as const;
  const help = helpHref === undefined ? supportHref : helpHref;

  return (
    <ScreenRoot>
      <TopBar title={t.title} align="start" />
      <Box component="main" sx={{ display: 'flex', flexDirection: 'column', pt: 2 }}>
        <ListGroup label={t.title}>
          <ListRow
            leading={<InitialsAvatar name={account.name} size="lg" />}
            title={
              <>
                {account.name}
                <Box component="span" sx={visuallyHidden}>
                  . {t.yourProfile}
                </Box>
              </>
            }
            description={account.email}
            divider={false}
            onClick={() => nav.go('your-profile')}
          />
        </ListGroup>

        <GroupLabel>{t.prefs}</GroupLabel>
        <ListGroup label={t.prefs}>
          <PrefRow>
            <RadioGroup
              label={t.language}
              name="language"
              value={locale}
              onChange={(v) => onLocaleChange(v as Locale)}
              options={[
                { value: 'es', label: t.spanish },
                { value: 'en', label: t.english },
              ]}
            />
          </PrefRow>
          <PrefRow>
            <RadioGroup
              label={t.appearance}
              name="appearance"
              value={appearance}
              onChange={(v) => setAppearance(v as AppearanceMode)}
              options={[
                { value: 'light', label: t.light },
                { value: 'dark', label: t.dark },
                { value: 'system', label: t.phoneTheme },
              ]}
            />
          </PrefRow>
        </ListGroup>

        <GroupLabel>{t.support}</GroupLabel>
        <ListGroup label={t.support}>
          {help && <ListRow leading={<HelpOutlineRounded sx={icon} />} title={t.help} onClick={() => window.open(help, '_blank', 'noopener')} />}
          <ListRow leading={<LockOutlined sx={icon} />} title={t.privacy} divider={false} onClick={() => nav.go('privacy-policy')} />
        </ListGroup>

        <Box sx={{ px: `${layout.gutter.mobile}px`, pt: 8, pb: 6 }}>
          <Button
            variant="secondary"
            fullWidth
            startIcon={<LogoutRounded />}
            onClick={() => setSheet(true)}
            sx={{ color: bs.status.danger.fg, borderColor: bs.status.danger.border, '@media (hover: hover)': { '&:hover': { backgroundColor: bs.status.danger.bg } } }}
          >
            {t.logout}
          </Button>
        </Box>
      </Box>

      <BottomNav value="profile" />

      <BottomSheet
        open={sheet}
        onClose={() => setSheet(false)}
        title={t.sheetTitle}
        description={t.sheetBody}
        disablePortal
        actions={
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
            <Button
              variant="destructive"
              fullWidth
              loading={signingOut}
              onClick={() => {
                if (!onSignOut) {
                  setSheet(false);
                  toast.show({ message: t.done, severity: 'neutral' });
                  nav.reset('welcome');
                  return;
                }
                setSigningOut(true);
                Promise.resolve(onSignOut()).finally(() => setSigningOut(false));
              }}
            >
              {t.confirm}
            </Button>
            <Button variant="quiet" fullWidth onClick={() => setSheet(false)}>
              {t.cancel}
            </Button>
          </Box>
        }
      />
    </ScreenRoot>
  );
}

/** Perfil: compact account card (opens Tu perfil), preferences (language dropdown, phone-theme checkbox + light/dark dropdown), help and legal, and a separate logout button. */
export function ProfileScreen({ signOutOpen, account, onSignOut, helpHref, defaultAppearance }: ProfileScreenProps) {
  // The language selector flips the whole screen locally; it also follows the Storybook toolbar.
  const global = useLocale();
  const nav = useNav();
  const settings = useSettings();
  const [local, setLocal] = useState<Locale>(global);
  useEffect(() => setLocal(global), [global]);
  // In the app the language is the app-level setting (already provided by AppProviders), so the whole app flips.
  const inApp = Boolean(nav.route.name);
  const locale = inApp ? global : local;
  const setLocale = inApp ? settings.setLocale : setLocal;
  return (
    <LocaleProvider locale={locale}>
      <ToastProvider offsetBottom={80}>
        <ProfileContent signOutOpen={signOutOpen} account={account} onSignOut={onSignOut} onLocaleChange={setLocale} helpHref={helpHref} defaultAppearance={defaultAppearance} />
      </ToastProvider>
    </LocaleProvider>
  );
}
