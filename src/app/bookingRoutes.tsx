import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createBooking } from '../api/bookings';
import { ApiError } from '../api/client';
import type { ApiBooking } from '../api/types';
import { Button } from '../components/actions/Button/Button';
import { InlineAlert } from '../components/feedback/InlineAlert/InlineAlert';
import { TopBar } from '../components/navigation/TopBar/TopBar';
import type { BookingDetail } from '../domain/booking';
import { businessUnits } from '../domain/units';
import { useT } from '../i18n/locale';
import { BookingConfirmedScreen } from '../screens/booking/BookingConfirmedScreen/BookingConfirmedScreen';
import { ConfirmBookingScreen, type ConfirmBookingScreenProps } from '../screens/booking/ConfirmBookingScreen/ConfirmBookingScreen';
import { BookingDetailScreen } from '../screens/bookings/BookingDetailScreen/BookingDetailScreen';
import { BookingsScreen } from '../screens/bookings/BookingsScreen/BookingsScreen';
import { HomeScreen } from '../screens/home/HomeScreen/HomeScreen';
import { ScreenBody, ScreenRoot } from '../screens/profile/ui';
import { alertFor, apiMessages } from './apiMessages';
import { bookingToDetail, isOnline, isUpcoming, rememberConfirmValues, toCreateBody, type ConfirmValues } from './bookingModel';
import { useCatalog } from './catalog';
import { useNav } from './nav';
import { ScreenSkeleton } from './ScreenSkeleton';
import { useSession } from './session';
import { useBooking, useMyBookings } from './useBookings';

/* Route-level wrappers of the booking flow, Reservas and Inicio: they call the API, the screens stay presentational. */

const messages = {
  es: {
    incompleteTitle: 'Falta información en tu reserva',
    incomplete: 'Vuelve a elegir el paquete y el horario.',
    startOver: 'Empezar de nuevo',
    vehicleTitle: 'Necesitamos la marca, el modelo y el año',
    vehicle: 'Por ahora el sistema los pide para reservar. Escríbelos en «Marca y modelo»; los recordamos para la próxima vez.',
    vehicleField: 'Escribe marca, modelo y año. Por ejemplo: Toyota Corolla 2019.',
    badDateTitle: 'Ese horario ya no es válido',
    badDate: 'Elige otro día u horario para continuar.',
    badDateAction: 'Cambiar horario',
    unavailableTitle: 'Esta opción ya no está disponible',
    unavailable: 'El paquete, el centro o la subasta cambiaron. Empieza la reserva de nuevo.',
    invalidTitle: 'Revisa los datos',
    invalid: 'La dirección o los datos de la subasta no son válidos. Revísalos e inténtalo de nuevo.',
    loadErrorTitle: 'No pudimos cargar la reserva',
    reservation: 'Reserva',
  },
  en: {
    incompleteTitle: 'Your booking is missing something',
    incomplete: 'Choose the package and the time again.',
    startOver: 'Start over',
    vehicleTitle: 'We need the make, model and year',
    vehicle: 'For now the system needs them to book. Type them in "Make and model"; we remember them for next time.',
    vehicleField: 'Enter make, model and year. For example: Toyota Corolla 2019.',
    badDateTitle: 'That time is no longer valid',
    badDate: 'Pick another day or time to continue.',
    badDateAction: 'Change time',
    unavailableTitle: 'This option is no longer available',
    unavailable: 'The package, center or auction changed. Start the booking again.',
    invalidTitle: 'Check the details',
    invalid: 'The address or the auction details are not valid. Check them and try again.',
    loadErrorTitle: "We couldn't load the booking",
    reservation: 'Booking',
  },
};

type ConfirmState = Pick<ConfirmBookingScreenProps, 'alert' | 'vehicleError'> & { confirming: boolean };

/** Confirmar: creates the booking. Card goes on to pay; "Pagar en sitio" is confirmed with the payment pending. */
export function ConfirmBookingRoute() {
  const t = useT(messages);
  const api = useT(apiMessages);
  const nav = useNav();
  const [state, setState] = useState<ConfirmState>({ confirming: false });
  const busy = useRef(false); // one tap = one booking, even before React re-renders

  const onConfirm = useCallback(
    async (values: ConfirmValues) => {
      if (busy.current) return;
      const p = nav.route.params ?? {};
      const unit = businessUnits.find((u) => u === p.unit) ?? 'detailing';
      const action = (label: string, onClick: () => void) => (
        <Button variant="quiet" size="sm" onClick={onClick}>
          {label}
        </Button>
      );
      const startOver = action(t.startOver, () => nav.reset('home'));
      const body = toCreateBody({ ...values, unit, packageId: p.packageId ?? '', date: p.date ?? '', time: p.time ?? '' });
      if (!body) return setState({ confirming: false, alert: { title: t.incompleteTitle, message: t.incomplete, action: startOver } });
      busy.current = true;
      setState({ confirming: true });
      try {
        const booking = await createBooking(body);
        rememberConfirmValues(values);
        // Replace the stack: going back must never land on Confirmar again (a second tap would book twice).
        nav.reset(isOnline(body.paymentMethod) ? 'booking-payment' : 'booking-confirmed', { bookingId: booking.id });
      } catch (e) {
        const errors = e instanceof ApiError && e.statusCode === 400 ? e.errors : [];
        const has = (test: (f: (typeof errors)[number]) => boolean) => errors.some(test);
        if (has((f) => f.field.startsWith('vehicle'))) setState({ confirming: false, vehicleError: t.vehicleField, alert: { title: t.vehicleTitle, message: t.vehicle } });
        else if (has((f) => f.code === 'in_the_past' || f.code === 'too_far')) setState({ confirming: false, alert: { title: t.badDateTitle, message: t.badDate, action: action(t.badDateAction, nav.back) } });
        else if (has((f) => f.code.startsWith('unknown_'))) setState({ confirming: false, alert: { title: t.unavailableTitle, message: t.unavailable, action: startOver } });
        else if (errors.length) setState({ confirming: false, alert: { title: t.invalidTitle, message: t.invalid } });
        else setState({ confirming: false, alert: alertFor(e, api) });
      } finally {
        busy.current = false;
      }
    },
    [nav, t, api],
  );
  return <ConfirmBookingScreen onConfirm={onConfirm} {...state} />;
}

export function LoadError({ title, onRetry, onBack }: { title?: string; onRetry: () => void; onBack?: () => void }) {
  const t = useT(messages);
  const api = useT(apiMessages);
  const nav = useNav();
  return (
    <ScreenRoot>
      <TopBar title={t.reservation} onBack={onBack ?? nav.back} />
      <ScreenBody>
        <InlineAlert
          severity="error"
          title={title ?? t.loadErrorTitle}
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

const POLL_MS = 2000;
const POLL_FOR_MS = 30000;
/** A card booking stays `pending_confirmation` until Stripe's webhook marks the payment paid. */
const awaitingWebhook = (b: ApiBooking) => b.payment.method !== null && isOnline(b.payment.method) && b.status === 'pending_confirmation' && b.payment.status === 'pending';

/** Confirmación. After a card payment it polls the booking (2 s, up to 30 s) until the webhook flips it. */
export function BookingConfirmedRoute({ bookingId }: { bookingId?: string }) {
  const nav = useNav();
  const { user } = useSession();
  const catalog = useCatalog();
  const { status, booking, refresh, reload } = useBooking(bookingId);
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
  if (status === 'loading' && bookingId) return <ScreenSkeleton />;
  if (status === 'error' || !detail) return <LoadError onRetry={reload} onBack={() => nav.reset('bookings')} />;
  return <BookingConfirmedScreen booking={detail} paymentState={waiting ? (gaveUp ? 'delayed' : 'processing') : undefined} />;
}

/** My bookings in the screens' shape, plus the load state. */
function useMyBookingDetails() {
  const { user } = useSession();
  const catalog = useCatalog();
  const { status, bookings, reload } = useMyBookings();
  const details = useMemo(() => bookings.map((b) => bookingToDetail(b, user, catalog)), [bookings, user, catalog]);
  return { status, details, reload };
}

/** Reservas: GET /v1/bookings, one list (upcoming first, then history). */
export function BookingsRoute() {
  const { status, details, reload } = useMyBookingDetails();
  return <BookingsScreen bookings={details} state={status === 'loading' ? 'loading' : status === 'error' ? 'error' : 'default'} onRetry={reload} />;
}

/** Inicio: greeting, the soonest upcoming booking (if any) and the three units. */
export function HomeRoute() {
  const { user } = useSession();
  const { status, details } = useMyBookingDetails();
  const next = useMemo(() => details.filter(isUpcoming).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0] ?? null, [details]);
  return <HomeScreen name={user?.firstName} next={next} loadingNext={status === 'loading'} />;
}

/** Loads one booking and hands the presentational screen the shape it renders. */
function BookingGate({ id, children }: { id?: string; children: (b: BookingDetail) => ReactNode }) {
  const { user } = useSession();
  const catalog = useCatalog();
  const { status, booking, reload } = useBooking(id);
  const detail = useMemo(() => (booking ? bookingToDetail(booking, user, catalog) : null), [booking, user, catalog]);
  if (status === 'loading' && id) return <ScreenSkeleton />;
  if (status === 'error' || !detail) return <LoadError onRetry={reload} />;
  return <>{children(detail)}</>;
}

/** Detalle de reserva: status, details, inline receipt and "Pagar" while a card payment is pending. */
export function BookingDetailRoute({ bookingId }: { bookingId?: string }) {
  const nav = useNav();
  return <BookingGate id={bookingId}>{(b) => <BookingDetailScreen booking={b} onPay={() => nav.go('booking-payment', { bookingId: b.serverId ?? b.id })} />}</BookingGate>;
}
