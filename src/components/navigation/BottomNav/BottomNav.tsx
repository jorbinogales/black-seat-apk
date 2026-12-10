import EventNoteOutlined from '@mui/icons-material/EventNoteOutlined';
import EventNoteRounded from '@mui/icons-material/EventNoteRounded';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import HomeRounded from '@mui/icons-material/HomeRounded';
import PersonOutlineRounded from '@mui/icons-material/PersonOutlineRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import Badge from '@mui/material/Badge';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Box from '@mui/material/Box';
import { useContext, type ReactNode } from 'react';
import { ShellNavContext, useNav } from '../../../app/nav';
import { useT } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { layout, radius, transition, zLayer } from '../../../theme/tokens';

export type ClientDestination = 'home' | 'bookings' | 'profile';

export interface NavDestination {
  value: string;
  label: string;
  /** Outlined glyph at rest. */
  icon: ReactNode;
  /** Filled glyph when active. */
  activeIcon?: ReactNode;
  /** `true` dot or unread count. */
  badge?: boolean | number;
  href?: string;
}

const messages = {
  es: {
    nav: 'Navegación principal',
    home: 'Inicio',
    bookings: 'Reservas',
    profile: 'Perfil',
  },
  en: {
    nav: 'Main navigation',
    home: 'Home',
    bookings: 'Bookings',
    profile: 'Profile',
  },
};

/** Localized destinations of the client app: Inicio · Reservas · Perfil. Override `badge` per screen. */
export function useNavDestinations(): NavDestination[] {
  const t = useT(messages);
  return [
    { value: 'home', label: t.home, icon: <HomeOutlined />, activeIcon: <HomeRounded /> },
    { value: 'bookings', label: t.bookings, icon: <EventNoteOutlined />, activeIcon: <EventNoteRounded /> },
    { value: 'profile', label: t.profile, icon: <PersonOutlineRounded />, activeIcon: <PersonRounded /> },
  ];
}

export interface BottomNavProps {
  /** Custom destinations; defaults to the three client ones. */
  destinations?: NavDestination[];
  /** Badges keyed by destination value, merged onto presets: `{ bookings: 1 }`. */
  badges?: Record<string, boolean | number>;
  value: string;
  onChange?: (value: string) => void;
  /** The app shell's persistent instance (stays put while screens animate). */
  shell?: boolean;
  position?: 'sticky' | 'fixed' | 'static';
}

/** Mobile bottom navigation with an orange-tinted active pill and safe-area padding. */
export function BottomNav({ destinations, badges, value, onChange, position = 'sticky', shell = false }: BottomNavProps) {
  const t = useT(messages);
  const nav = useNav();
  const shellOwnsNav = useContext(ShellNavContext);
  const preset = useNavDestinations();
  const items = (destinations ?? preset).map((d) => ({ ...d, badge: badges?.[d.value] ?? d.badge }));
  if (shellOwnsNav && !shell) return null;
  return (
    <Box
      component="nav"
      aria-label={t.nav}
      sx={{
        position,
        ...(position !== 'static' && { bottom: 0, left: 0, right: 0, zIndex: zLayer.bottomBar }),
        mt: 'auto',
        backgroundColor: bs.surface.raised,
        borderTop: `1px solid ${bs.border.subtle}`,
        pb: layout.safeAreaBottom,
      }}
    >
      <BottomNavigation showLabels value={value} onChange={(_, next: string) => {
        onChange?.(next);
        if (next !== value) nav.reset(next);
      }} sx={{ maxWidth: layout.maxWidth.mobile, mx: 'auto' }}>
        {items.map((d) => {
          const selected = d.value === value;
          const glyph = selected ? (d.activeIcon ?? d.icon) : d.icon;
          return (
            <BottomNavigationAction
              key={d.value}
              value={d.value}
              data-tour={`nav-${d.value}`}
              label={d.label}
              aria-current={selected ? 'page' : undefined}
              {...(d.href ? { component: 'a', href: d.href } : {})}
              icon={
                <Box
                  sx={{
                    display: 'grid',
                    placeItems: 'center',
                    width: 56,
                    height: 30,
                    borderRadius: `${radius.pill}px`,
                    backgroundColor: selected ? bs.selection.bg : 'transparent',
                    color: selected ? bs.brand.primary : 'inherit',
                    transition: transition('background-color'),
                  }}
                >
                  {d.badge ? (
                    <Badge color="primary" variant={d.badge === true ? 'dot' : 'standard'} badgeContent={d.badge === true ? undefined : d.badge} max={99}>
                      {glyph}
                    </Badge>
                  ) : (
                    glyph
                  )}
                </Box>
              }
            />
          );
        })}
      </BottomNavigation>
    </Box>
  );
}
