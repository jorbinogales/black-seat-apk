import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { isUpcoming } from '../../../app/bookingModel';
import { useNav } from '../../../app/nav';
import { formatDateMedium } from '../../../blacksix/shared/format';
import { Button } from '../../../components/actions/Button/Button';
import { getStatusLabel, type BookingStatus } from '../../../domain/status';
import { formatSlotTime } from '../../../components/date-time/TimeSlot/TimeSlot';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { SkeletonGroup, SkeletonListRow } from '../../../components/feedback/Skeleton/Skeleton';
import { ListGroup, ListRow } from '../../../components/layout/ListRow/ListRow';
import { BottomNav } from '../../../components/navigation/BottomNav/BottomNav';
import { TopBar } from '../../../components/navigation/TopBar/TopBar';
import { NoItemsState } from '../../../components/screen-states/StatePresets/StatePresets';
import type { BookingDetail } from '../../../domain/booking';
import { unitMeta } from '../../../domain/units';
import { useLocale, useT } from '../../../i18n/locale';
import { getBookingDetail } from '../../../mocks/bookings';
import { bs } from '../../../theme/theme';
import { layout } from '../../../theme/tokens';
import { ScreenRoot } from '../../profile/ui';

const messages = {
  es: {
    title: 'Reservas',
    upcoming: 'Próximas',
    history: 'Historial',
    loading: 'Cargando tus reservas',
    errorTitle: 'No pudimos cargar tus reservas',
    errorBody: 'Revisa tu conexión e inténtalo de nuevo.',
    retry: 'Reintentar',
    emptyTitle: 'Aún no tienes reservas',
    emptyBody: 'Reserva Detailing, Towing o Personal Washing en dos toques desde Inicio.',
    book: 'Reservar un servicio',
  },
  en: {
    title: 'Bookings',
    upcoming: 'Upcoming',
    history: 'History',
    loading: 'Loading your bookings',
    errorTitle: "We couldn't load your bookings",
    errorBody: 'Check your connection and try again.',
    retry: 'Try again',
    emptyTitle: 'You have no bookings yet',
    emptyBody: 'Book Detailing, Towing or Personal Washing in a couple of taps from Home.',
    book: 'Book a service',
  },
};

const mockBookings = ['BS-24117', 'BS-24120', 'BS-24090', 'BS-24071'].map(getBookingDetail);
const when = (b: BookingDetail) => `${b.date}${b.time}`;

export interface BookingsScreenProps {
  /** Storybook falls back to a few mock bookings. */
  bookings?: BookingDetail[];
  state?: 'default' | 'loading' | 'error';
  onRetry?: () => void;
}

const stateText = { es: { pending_confirmation: 'Sin confirmar', confirmed: 'Confirmada' }, en: { pending_confirmation: 'Not confirmed', confirmed: 'Confirmed' } };

/** Plain text, no pill: confirmed in brand orange, unconfirmed in the main text color, the rest muted. */
function BookingState({ status }: { status: BookingStatus }) {
  const locale = useLocale();
  const label = status === 'pending_confirmation' || status === 'confirmed' ? stateText[locale][status] : getStatusLabel('booking', status, locale);
  const color = status === 'confirmed' ? bs.status.brand.fg : status === 'pending_confirmation' ? bs.text.primary : bs.text.secondary;
  return (
    <Typography variant="label" component="span" sx={{ color, fontWeight: 650, whiteSpace: 'nowrap' }}>
      {label}
    </Typography>
  );
}

/** Reservas: one list, upcoming on top (soonest first) and the history below (newest first). No tabs. */
export function BookingsScreen({ bookings = mockBookings, state = 'default', onRetry }: BookingsScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const upcoming = bookings.filter(isUpcoming).sort((a, b) => when(a).localeCompare(when(b)));
  const history = bookings.filter((b) => !isUpcoming(b)).sort((a, b) => when(b).localeCompare(when(a)));

  const group = (title: string, list: BookingDetail[]) =>
    list.length > 0 && (
      <Box component="section" aria-label={title}>
        <Typography variant="label" component="h2" sx={{ px: `${layout.gutter.mobile}px`, pt: 5, pb: 1, color: bs.text.secondary }}>
          {title}
        </Typography>
        <ListGroup label={title}>
          {list.map((b) => (
            <ListRow
              key={b.id}
              title={`${unitMeta[b.unit].name} · ${b.package.name[locale]}`}
              description={`${formatDateMedium(b.date, locale)} · ${formatSlotTime(b.time, locale)} · ${b.id}`}
              trailing={<BookingState status={b.status} />}
              onClick={() => nav.go('booking-detail', { bookingId: b.serverId ?? b.id })}
            />
          ))}
        </ListGroup>
      </Box>
    );

  return (
    <ScreenRoot>
      <TopBar title={t.title} />
      <Box component="main" sx={{ display: 'flex', flexDirection: 'column', flex: 1, pb: 6 }}>
        {state === 'loading' && (
          <SkeletonGroup label={t.loading}>
            {[0, 1, 2, 3].map((i) => (
              <SkeletonListRow key={i} />
            ))}
          </SkeletonGroup>
        )}
        {state === 'error' && (
          <Box sx={{ px: `${layout.gutter.mobile}px` }}>
            <InlineAlert
              severity="error"
              title={t.errorTitle}
              action={
                onRetry && (
                  <Button variant="quiet" size="sm" onClick={onRetry}>
                    {t.retry}
                  </Button>
                )
              }
            >
              {t.errorBody}
            </InlineAlert>
          </Box>
        )}
        {state === 'default' && bookings.length === 0 && (
          <Box sx={{ px: `${layout.gutter.mobile}px` }}>
            <NoItemsState layout="inline" title={t.emptyTitle} description={t.emptyBody} primaryAction={<Button onClick={() => nav.reset('home')}>{t.book}</Button>} />
          </Box>
        )}
        {state === 'default' && (
          <>
            {group(t.upcoming, upcoming)}
            {group(t.history, history)}
          </>
        )}
      </Box>
      <BottomNav value="bookings" />
    </ScreenRoot>
  );
}
