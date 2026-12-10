import Box from '@mui/material/Box';
import { useCatalog } from '../../../app/catalog';
import { useNav } from '../../../app/nav';
import { BusinessUnitCard } from '../../../blacksix/BusinessUnitCard/BusinessUnitCard';
import { NextAppointmentCard } from '../../../blacksix/NextAppointmentCard/NextAppointmentCard';
import { SkeletonCard, SkeletonGroup } from '../../../components/feedback/Skeleton/Skeleton';
import { SectionHeader } from '../../../components/layout/SectionHeader/SectionHeader';
import { BottomNav } from '../../../components/navigation/BottomNav/BottomNav';
import { GuidedTour } from '../../../components/overlays/GuidedTour/GuidedTour';
import { TopBar } from '../../../components/navigation/TopBar/TopBar';
import type { BookingDetail } from '../../../domain/booking';
import { businessUnits } from '../../../domain/units';
import { useT } from '../../../i18n/locale';
import { getBookingDetail } from '../../../mocks/bookings';
import { layout } from '../../../theme/tokens';

const messages = {
  es: {
    hello: (name?: string) => (name ? `Hola, ${name}` : 'Hola'),
    lead: '¿Qué necesita tu auto hoy?',
    next: 'Tu próxima cita',
    loadingNext: 'Cargando tu próxima cita',
    units: 'Reserva un servicio',
    tour: [
      { target: 'units', title: 'Elige un servicio', body: 'Toca Detailing, Towing o Personal Washing para reservar. Son solo 3 pasos.' },
      { target: 'next', title: 'Tu próxima cita', body: 'Aquí aparece tu siguiente reserva. Tócala para ver el detalle o cómo llegar.' },
      { target: 'nav-bookings', title: 'Tus reservas', body: 'Todas tus reservas, próximas y pasadas, están aquí.' },
      { target: 'nav-profile', title: 'Tu perfil', body: 'Cambia tus datos, el idioma o el tema, y pide ayuda por WhatsApp.' },
    ],
  },
  en: {
    hello: (name?: string) => (name ? `Hi, ${name}` : 'Hi'),
    lead: 'What does your car need today?',
    next: 'Your next appointment',
    loadingNext: 'Loading your next appointment',
    units: 'Book a service',
    tour: [
      { target: 'units', title: 'Pick a service', body: 'Tap Detailing, Towing or Personal Washing to book. It takes just 3 steps.' },
      { target: 'next', title: 'Your next appointment', body: 'Your next booking shows up here. Tap it for the details or directions.' },
      { target: 'nav-bookings', title: 'Your bookings', body: 'All your bookings, upcoming and past, are here.' },
      { target: 'nav-profile', title: 'Your profile', body: 'Change your details, language or theme, and get help on WhatsApp.' },
    ],
  },
};

export interface HomeScreenProps {
  /** First name of the signed-in customer. */
  name?: string;
  /** Soonest upcoming booking; `null` = none. Storybook falls back to the mock BS-24117. */
  next?: BookingDetail | null;
  loadingNext?: boolean;
}

/** Inicio: greeting, the next appointment (if any) and the three units. Tapping a unit starts the booking. */
export function HomeScreen({ name = 'Andrea', next, loadingNext = false }: HomeScreenProps) {
  const t = useT(messages);
  const nav = useNav();
  const catalog = useCatalog();
  const gutter = `${layout.gutter.mobile}px`;
  const upcoming = next === undefined ? getBookingDetail('BS-24117') : next;
  const fromPrice = (unit: (typeof businessUnits)[number]) => {
    const prices = catalog.getPackagesForUnit(unit).map((p) => p.price);
    return prices.length ? Math.min(...prices) : undefined;
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }}>
      <TopBar tone="inverse" title={t.hello(name)} subtitle={t.lead} />
      <Box component="main" sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, px: gutter, pt: 6, pb: 8 }}>
        {loadingNext ? (
          <SkeletonGroup label={t.loadingNext}>
            <SkeletonCard />
          </SkeletonGroup>
        ) : (
          upcoming && (
            <Box component="section" data-tour="next" sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <SectionHeader title={t.next} />
              <NextAppointmentCard booking={upcoming} onView={() => nav.go('booking-detail', { bookingId: upcoming.serverId ?? upcoming.id })} />
            </Box>
          )
        )}
        <Box component="section" data-tour="units" sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <SectionHeader title={t.units} />
          {businessUnits.map((u) => (
            <BusinessUnitCard key={u} unit={u} variant="compact" fromPrice={fromPrice(u)} onSelect={(unit) => nav.go('choose-package', { unit })} />
          ))}
        </Box>
      </Box>
      <BottomNav value="home" />
      <GuidedTour id="home" steps={t.tour} enabled={!loadingNext} />
    </Box>
  );
}
