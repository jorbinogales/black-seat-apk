import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createBooking } from '../api/bookings';
import { ApiError } from '../api/client';
import type { ApiBooking } from '../api/types';
import { Button } from '../components/actions/Button/Button';
import { InlineAlert } from '../components/feedback/InlineAlert/InlineAlert';
import { TopBar } from '../components/navigation/TopBar/TopBar';
import type { BookingDetail } from '../domain/booking';
import { useT } from '../i18n/locale';
import { BookingConfirmedScreen } from '../screens/booking/BookingConfirmedScreen/BookingConfirmedScreen';
import { ReceiptScreen } from '../screens/booking/ReceiptScreen/ReceiptScreen';
import { ReviewSummaryScreen, type ReviewSummaryScreenProps } from '../screens/booking/ReviewSummaryScreen/ReviewSummaryScreen';
import { ActiveBookingsScreen } from '../screens/bookings/ActiveBookingsScreen/ActiveBookingsScreen';
import { CancelBookingScreen } from '../screens/bookings/CancelBookingScreen/CancelBookingScreen';
import { CancelledBookingsScreen } from '../screens/bookings/CancelledBookingsScreen/CancelledBookingsScreen';
import { CompletedBookingsScreen } from '../screens/bookings/CompletedBookingsScreen/CompletedBookingsScreen';
import { LiveLocationScreen } from '../screens/bookings/LiveLocationScreen/LiveLocationScreen';
import { TrackOrderScreen } from '../screens/bookings/TrackOrderScreen/TrackOrderScreen';
import { findBooking } from '../screens/bookings/data';
import { ScreenBody, ScreenRoot } from '../screens/profile/ui';
import { alertFor, apiMessages } from './apiMessages';
import { bookingToDetail, isOnline, toCreateBody } from './bookingModel';
import { useCatalog } from './catalog';
import { useNav } from './nav';
import { ScreenSkeleton } from './ScreenSkeleton';
import { useSession } from './session';
import { isServerId, useBooking, useMyBookings } from './useBookings';

/* Route-level wrappers of the booking flow and "Mis reservas": they call the API, the screens stay presentational. */

const messages = {
  es: {
    incompleteTitle: 'Falta información en tu reserva',
    incomplete: 'Revisa los pasos anteriores: falta elegir algo para poder reservar.',
    incompleteAction: 'Revisar',
    badDateTitle: 'Ese horario ya no es válido',
    badDate: 'La fecha y la hora deben ser futuras y de menos de un año. Elige otra para continuar.',
    badDateAction: 'Cambiar fecha',
    unavailableTitle: 'Esta opción ya no está disponible',
    unavailable: 'El paquete o el lugar que elegiste cambió. Vuelve atrás y elige de nuevo.',
    unavailableAction: 'Volver al paquete',
    loadErrorTitle: 'No pudimos cargar la reserva',
    reservation: 'Reserva',
    bookingsTitle: 'Mis reservas',
  },
  en: {
    incompleteTitle: 'Your booking is missing something',
    incomplete: 'Check the previous steps: something still needs to be chosen before you can book.',
    incompleteAction: 'Review',
    badDateTitle: 'That time is no longer valid',
    badDate: 'The date and time must be in the future and less than a year away. Pick another to continue.',
    badDateAction: 'Change date',
    unavailableTitle: 'This option is no longer available',
    unavailable: 'The package or place you chose has changed. Go back and choose again.',
    unavailableAction: 'Back to package',
    loadErrorTitle: "We couldn't load the booking",
    reservation: 'Booking',
    bookingsTitle: 'My bookings',
  },
};

type Params = Record<string, string>;

/** Resumen: creates the booking. Card goes on to pay; Zelle/cash are already confirmed with the payment pending. */
export function ReviewSummaryRoute() {
  const t = useT(messages);
  const api = useT(apiMessages);
  const nav = useNav();
  const [state, setState] = useState<{ confirming: boolean; alert?: NonNullable<ReviewSummaryScreenProps['alert']> }>({ confirming: false });
  const busy = useRef(false); // one tap = one booking, even before React re-renders

  const onConfirm = useCallback(
    async (params: Params) => {
      if (busy.current) return;
      const goTo = (route: string, label: string) => (
        <Button variant="quiet" size="sm" onClick={() => nav.go(route, params)}>
          {label}
        </Button>
      );
      const body = toCreateBody(params);
      if (!body) return setState({ confirming: false, alert: { title: t.incompleteTitle, message: t.incomplete, action: goTo('select-vehicle', t.incompleteAction) } });
      busy.current = true;
      setState({ confirming: true });
      try {
        const booking = await createBooking(body);
        // Replace the stack: going back must never land on Resumen again (a second tap would book twice).
        nav.reset(isOnline(body.paymentMethod) ? 'booking-payment' : 'booking-confirmed', { bookingId: booking.id });
      } catch (e) {
        const codes = e instanceof ApiError && e.statusCode === 400 ? e.errors.map((f) => f.code) : [];
        const towing = params.unit === 'towing';
        const alert = codes.some((c) => c === 'in_the_past' || c === 'too_far')
          ? { title: t.badDateTitle, message: t.badDate, action: goTo(towing ? 'auction-pickup' : 'schedule', t.badDateAction) }
          : codes.some((c) => c.startsWith('unknown_'))
            ? { title: t.unavailableTitle, message: t.unavailable, action: goTo(towing ? 'auction-pickup' : 'choose-package', t.unavailableAction) }
            : alertFor(e, api);
        setState({ confirming: false, alert });
      } finally {
        busy.current = false;
      }
    },
    [nav, t, api],
  );
  return <ReviewSummaryScreen onConfirm={onConfirm} confirming={state.confirming} alert={state.alert} promo={false} />;
}

function LoadError({ onRetry, onBack }: { onRetry: () => void; onBack?: () => void }) {
  const t = useT(messages);
  const api = useT(apiMessages);
  const nav = useNav();
  return (
    <ScreenRoot>
      <TopBar title={t.reservation} onBack={onBack ?? nav.back} />
      <ScreenBody>
        <InlineAlert
          severity="error"
          title={t.loadErrorTitle}
          action={
            <Button variant="quiet" size="sm" onClick={onRetry}>
              {api.retry}
            </Button>
          }
        >
          {api.generic}
        </InlineAlert>
      </ScreenBody>
    </ScreenRoot>
  );
}

/** Loads one booking and hands the presentational screen the shape it renders. */
function BookingGate({ id, children }: { id: string; children: (b: BookingDetail) => ReactNode }) {
  const { user } = useSession();
  const catalog = useCatalog();
  const { status, booking, reload } = useBooking(id);
  const detail = useMemo(() => (booking ? bookingToDetail(booking, user, catalog) : null), [booking, user, catalog]);
  if (status === 'loading') return <ScreenSkeleton kind="form" />;
  if (status === 'error' || !detail) return <LoadError onRetry={reload} />;
  return <>{children(detail)}</>;
}

const POLL_MS = 2000;
const POLL_FOR_MS = 30000;
/** A card booking stays `pending_confirmation` until Stripe's webhook marks the payment paid. */
const awaitingWebhook = (b: ApiBooking) => b.payment.method !== null && isOnline(b.payment.method) && b.status === 'pending_confirmation' && b.payment.status === 'pending';

/** Reserva confirmada. After a card payment it polls the booking (2 s, up to 30 s) until the webhook flips it. */
export function BookingConfirmedRoute({ bookingId }: { bookingId?: string }) {
  const nav = useNav();
  const { user } = useSession();
  const catalog = useCatalog();
  const serverId = isServerId(bookingId) ? bookingId : undefined;
  const { status, booking, refresh, reload } = useBooking(serverId);
  const [gaveUp, setGaveUp] = useState(false);
  const waiting = Boolean(booking && awaitingWebhook(booking));

  useEffect(() => {
    if (!waiting) return;
    setGaveUp(false);
    const startedAt = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - startedAt >= POLL_FOR_MS) {
        clearInterval(timer);
        setGaveUp(true);
        return;
      }
      refresh().catch(() => {}); // a missed poll is not an error: the next one tries again
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [waiting, refresh]);

  const detail = useMemo(() => (booking ? bookingToDetail(booking, user, catalog) : null), [booking, user, catalog]);
  if (!serverId) return <BookingConfirmedScreen />;
  if (status === 'loading') return <ScreenSkeleton kind="form" />;
  if (status === 'error' || !detail) return <LoadError onRetry={reload} onBack={() => nav.reset('bookings')} />;
  return <BookingConfirmedScreen booking={detail} paymentState={waiting ? (gaveUp ? 'delayed' : 'processing') : undefined} />;
}

type Tab = 'active' | 'completed' | 'cancelled';
const tabOfStatus = (s: ApiBooking['status']): Tab => (s === 'completed' ? 'completed' : s === 'cancelled' ? 'cancelled' : 'active');
const screens = { active: ActiveBookingsScreen, completed: CompletedBookingsScreen, cancelled: CancelledBookingsScreen };

/** Mis reservas (the three tabs): GET /v1/bookings, split by status. */
export function BookingsRoute({ tab }: { tab: Tab }) {
  const { user } = useSession();
  const catalog = useCatalog();
  const { status, bookings, reload } = useMyBookings();
  const data = useMemo(() => {
    const out: Record<Tab, BookingDetail[]> = { active: [], completed: [], cancelled: [] };
    for (const b of bookings) out[tabOfStatus(b.status)].push(bookingToDetail(b, user, catalog));
    return out;
  }, [bookings, user, catalog]);
  const Screen = screens[tab];
  return <Screen bookings={data} state={status === 'loading' ? 'loading' : status === 'error' ? 'error' : 'default'} onRetry={reload} />;
}

/** Detail screens: a real booking id is fetched; a prototype id keeps the mock behaviour. */
export function TrackOrderRoute({ bookingId }: { bookingId?: string }) {
  return isServerId(bookingId) ? <BookingGate id={bookingId}>{(b) => <TrackOrderScreen booking={b} />}</BookingGate> : <TrackOrderScreen booking={findBooking(bookingId)} />;
}
export function ReceiptRoute({ bookingId }: { bookingId?: string }) {
  return isServerId(bookingId) ? <BookingGate id={bookingId}>{(b) => <ReceiptScreen booking={b} />}</BookingGate> : <ReceiptScreen bookingId={bookingId} />;
}
export function CancelBookingRoute({ bookingId }: { bookingId?: string }) {
  return isServerId(bookingId) ? <BookingGate id={bookingId}>{(b) => <CancelBookingScreen booking={b} />}</BookingGate> : <CancelBookingScreen booking={findBooking(bookingId)} />;
}
export function LiveLocationRoute({ bookingId }: { bookingId?: string }) {
  return isServerId(bookingId) ? <BookingGate id={bookingId}>{(b) => <LiveLocationScreen booking={b} />}</BookingGate> : <LiveLocationScreen booking={findBooking(bookingId)} />;
}
