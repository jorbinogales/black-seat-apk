import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPayment } from '../api/bookings';
import { ApiError } from '../api/client';
import { DEMO } from '../api/demo';
import type { PaymentAttempt } from '../api/types';
import { Button } from '../components/actions/Button/Button';
import { SkeletonGroup, SkeletonText } from '../components/feedback/Skeleton/Skeleton';
import type { BookingDetail } from '../domain/booking';
import { useLocale, useT } from '../i18n/locale';
import { PaymentScreen, type PaymentScreenProps } from '../screens/booking/PaymentScreen/PaymentScreen';
import { alertFor, apiMessages } from './apiMessages';
import { bookingToDetail, isPayable } from './bookingModel';
import { useCatalog } from './catalog';
import { useNav } from './nav';
import { ScreenSkeleton } from './ScreenSkeleton';
import { useSession } from './session';
import { getStripe, useStripeAppearance } from './stripe';
import { useBooking } from './useBookings';
import { LoadError } from './bookingRoutes';

const messages = {
  es: {
    loadErrorTitle: 'No pudimos preparar el pago',
    declinedTitle: 'No pudimos cobrar tu tarjeta',
    declinedHint: 'No se hizo ningún cargo. Revisa los datos o prueba con otra tarjeta.',
    unexpected: 'El pago no se completó. No se hizo ningún cargo: inténtalo de nuevo.',
    cardsLoading: 'Cargando los campos seguros de la tarjeta',
  },
  en: {
    loadErrorTitle: "We couldn't set up the payment",
    declinedTitle: "We couldn't charge your card",
    declinedHint: 'You were not charged. Check the details or try another card.',
    unexpected: 'The payment did not complete. You were not charged: try again.',
    cardsLoading: 'Loading the secure card fields',
  },
};

/** Lives inside <Elements>: confirms the PaymentIntent with the card typed in the PaymentElement. */
function CardPayment({ bookingId, booking, onPaid }: { bookingId: string; booking: BookingDetail; onPaid: () => void }) {
  const t = useT(messages);
  const api = useT(apiMessages);
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const [alert, setAlert] = useState<PaymentScreenProps['alert']>();
  const reopen = useRef(false); // after a decline the attempt is `failed` server-side: reopen it (same PaymentIntent) before retrying
  const [ready, setReady] = useState(false);

  const pay = useCallback(async () => {
    if (!stripe || !elements || paying) return;
    setPaying(true);
    setAlert(undefined);
    try {
      if (reopen.current) {
        await createPayment(bookingId, 'card');
        reopen.current = false;
      }
      // The WebView cannot rely on redirects: 3D Secure runs in-page and `if_required` only redirects for methods that must.
      const { error, paymentIntent } = await stripe.confirmPayment({ elements, redirect: 'if_required', confirmParams: { return_url: `${window.location.origin}/` } });
      if (error) {
        reopen.current = true;
        // Incomplete fields are already flagged inside the element itself.
        if (error.type !== 'validation_error') setAlert({ title: t.declinedTitle, message: `${error.message ?? t.unexpected} ${t.declinedHint}` });
      } else if (paymentIntent?.status === 'succeeded' || paymentIntent?.status === 'processing') {
        onPaid();
      } else {
        reopen.current = true;
        setAlert({ message: t.unexpected });
      }
    } catch (e) {
      if (e instanceof ApiError && e.statusCode === 409) onPaid(); // already paid or closed: the confirmation screen shows the truth
      else setAlert(alertFor(e, api));
    } finally {
      setPaying(false);
    }
  }, [stripe, elements, paying, bookingId, onPaid, t, api]);

  return (
    <PaymentScreen
      booking={booking}
      alert={alert}
      secureFields={<PaymentElement options={{ layout: 'tabs', defaultValues: { billingDetails: { address: { country: 'US' } } } }} onReady={() => setReady(true)} />}
      paying={paying}
      disabled={!stripe || !elements || !ready}
      onPay={pay}
    />
  );
}

/**
 * Pago (after "Confirmar reserva" with a card, or "Pagar" on a pending booking): opens the PaymentIntent through
 * the API, shows Stripe's PaymentElement and confirms in place.
 */
export function PaymentRoute({ bookingId }: { bookingId?: string }) {
  const t = useT(messages);
  const api = useT(apiMessages);
  const locale = useLocale();
  const nav = useNav();
  const { user } = useSession();
  const catalog = useCatalog();
  const appearance = useStripeAppearance();
  const { status, booking, reload } = useBooking(bookingId);
  const detail = useMemo(() => (booking ? bookingToDetail(booking, user, catalog) : null), [booking, user, catalog]);
  const [attempt, setAttempt] = useState<{ state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: PaymentAttempt }>({ state: 'loading' });
  const [tries, setTries] = useState(0);
  const stripeKey = attempt.state === 'ready' ? attempt.data.publishableKey : null;
  const stripePromise = useMemo(() => (attempt.state === 'ready' ? getStripe(stripeKey) : null), [attempt.state, stripeKey, tries]);
  const payable = Boolean(detail && isPayable(detail));

  // Stripe.js itself may fail to load (offline): say so and let the retry button try again.
  useEffect(() => {
    if (!stripePromise) return;
    let alive = true;
    stripePromise.then(
      (s) => alive && !s && setAttempt({ state: 'error', message: api.generic }),
      () => alive && setAttempt({ state: 'error', message: api.offline }),
    );
    return () => {
      alive = false;
    };
  }, [stripePromise, api]);

  const done = useCallback(() => bookingId && nav.reset('booking-confirmed', { bookingId }), [bookingId, nav]);

  // Nothing to pay (already paid, cash, cancelled): show the booking instead.
  useEffect(() => {
    if (detail && !payable && bookingId) {
      nav.reset('bookings');
      nav.go('booking-detail', { bookingId });
    }
  }, [detail, payable, bookingId, nav]);

  // Open (or reuse) the PaymentIntent and get its client secret.
  useEffect(() => {
    if (!bookingId || !payable || DEMO) return;
    let alive = true;
    setAttempt({ state: 'loading' });
    createPayment(bookingId, 'card').then(
      (data) => alive && setAttempt(data.clientSecret ? { state: 'ready', data } : { state: 'error', message: api.generic }),
      (e) => alive && setAttempt({ state: 'error', message: alertFor(e, api).message }),
    );
    return () => {
      alive = false;
    };
  }, [bookingId, payable, tries, api]);

  if (status === 'loading' || (detail && !payable)) return <ScreenSkeleton />;
  if (status === 'error' || !detail) return <LoadError title={t.loadErrorTitle} onRetry={reload} onBack={() => nav.reset('bookings')} />;

  if (DEMO) return <DemoPayment bookingId={bookingId!} booking={detail} onPaid={done} />;

  if (attempt.state === 'ready' && stripePromise) {
    return (
      <Elements key={attempt.data.clientSecret} stripe={stripePromise} options={{ clientSecret: attempt.data.clientSecret ?? undefined, appearance, locale }}>
        <CardPayment bookingId={bookingId!} booking={detail} onPaid={done} />
      </Elements>
    );
  }
  return (
    <PaymentScreen
      booking={detail}
      disabled
      alert={
        attempt.state === 'error'
          ? {
              title: t.loadErrorTitle,
              message: attempt.message,
              action: (
                <Button variant="quiet" size="sm" onClick={() => setTries((n) => n + 1)}>
                  {api.retry}
                </Button>
              ),
            }
          : undefined
      }
      secureFields={
        attempt.state === 'loading' && (
          <SkeletonGroup label={t.cardsLoading}>
            <SkeletonText lines={3} />
          </SkeletonGroup>
        )
      }
    />
  );
}

/** Demo mode: no Stripe. "Pagar" marks the booking paid in the in-browser API. */
function DemoPayment({ bookingId, booking, onPaid }: { bookingId: string; booking: BookingDetail; onPaid: () => void }) {
  const api = useT(apiMessages);
  const [paying, setPaying] = useState(false);
  const [alert, setAlert] = useState<PaymentScreenProps['alert']>();
  const pay = async () => {
    setPaying(true);
    try {
      await createPayment(bookingId, 'card');
      onPaid();
    } catch (e) {
      setAlert(alertFor(e, api));
      setPaying(false);
    }
  };
  return <PaymentScreen booking={booking} alert={alert} secureFields={<DemoCardNote />} paying={paying} onPay={pay} />;
}

function DemoCardNote() {
  const locale = useLocale();
  return <p style={{ margin: 0 }}>{locale === 'es' ? 'Modo demo: no se pide tarjeta ni se hace ningún cobro.' : 'Demo mode: no card is asked for and nothing is charged.'}</p>;
}
