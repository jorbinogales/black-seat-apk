import LockOutlined from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPayment } from '../api/bookings';
import { ApiError } from '../api/client';
import type { PaymentAttempt, WireMethod } from '../api/types';
import { PaymentPanel } from '../blacksix/PaymentPanel/PaymentPanel';
import { BottomActionBar } from '../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../components/actions/Button/Button';
import { InlineAlert } from '../components/feedback/InlineAlert/InlineAlert';
import { SkeletonGroup, SkeletonText } from '../components/feedback/Skeleton/Skeleton';
import type { BookingDetail } from '../domain/booking';
import { formatMoney } from '../i18n/format';
import { useLocale, useT } from '../i18n/locale';
import { paymentMethods } from '../mocks/catalog';
import { BookingTopBar } from '../screens/booking/ui';
import { ScreenBody, ScreenRoot } from '../screens/profile/ui';
import { alertFor, apiMessages } from './apiMessages';
import { bookingToDetail, isOnline, wireMethod } from './bookingModel';
import { useCatalog } from './catalog';
import { useNav } from './nav';
import { ScreenSkeleton } from './ScreenSkeleton';
import { useSession } from './session';
import { getStripe, useStripeAppearance } from './stripe';
import { useBooking } from './useBookings';

const messages = {
  es: {
    title: 'Pago',
    payNow: (amount: string) => `Pagar ${amount}`,
    confirmWith: (method: string) => `Confirmar con ${method}`,
    later: 'Pagar después',
    loadErrorTitle: 'No pudimos preparar el pago',
    retry: 'Reintentar',
    declinedTitle: 'No pudimos cobrar tu tarjeta',
    declinedHint: 'No se hizo ningún cargo. Revisa los datos o prueba con otra tarjeta; también puedes elegir otro método.',
    unexpected: 'El pago no se completó. No se hizo ningún cargo: inténtalo de nuevo.',
    notPending: 'Esta reserva ya no admite pagos.',
    offlineZelle: 'Tu reserva se confirma, pero el pago sigue pendiente hasta que recibamos tu Zelle. Verás el estado actualizado en la reserva.',
    offlineCash: 'Pagas al profesional cuando termine el servicio. El pago aparece como pendiente hasta entonces.',
    cardsLoading: 'Cargando los campos seguros de la tarjeta',
  },
  en: {
    title: 'Payment',
    payNow: (amount: string) => `Pay ${amount}`,
    confirmWith: (method: string) => `Confirm with ${method}`,
    later: 'Pay later',
    loadErrorTitle: "We couldn't set up the payment",
    retry: 'Try again',
    declinedTitle: "We couldn't charge your card",
    declinedHint: 'You were not charged. Check the details or try another card; you can also choose another method.',
    unexpected: 'The payment did not complete. You were not charged: try again.',
    notPending: 'This booking no longer accepts payments.',
    offlineZelle: 'Your booking is confirmed, but payment stays pending until we receive your Zelle. You will see the updated status on the booking.',
    offlineCash: 'You pay the professional when the service is done. Payment shows as pending until then.',
    cardsLoading: 'Loading the secure card fields',
  },
};

// Checkout offers card, Zelle and cash; the card number is typed in Stripe's PaymentElement, never in our own inputs.
const methods = paymentMethods.filter((m) => m.kind !== 'apple-pay').map((m) => ({ ...m, detail: undefined }));

interface ViewProps {
  booking: BookingDetail;
  method: WireMethod;
  onMethod: (m: WireMethod) => void;
  /** The provider's secure fields, for the card. */
  secureFields?: ReactNode;
  alert?: { title?: string; message: string; severity?: 'error' | 'info' };
  action: { label: string; onClick: () => void; loading: boolean; disabled: boolean };
  onLater: () => void;
}

/** The checkout screen: PaymentPanel (method, secure fields, amount) and the one action. */
function PaymentView({ booking, method, onMethod, secureFields, alert, action, onLater }: ViewProps) {
  const t = useT(messages);
  return (
    <ScreenRoot>
      <BookingTopBar title={t.title} step={3} onBack={onLater} />
      <ScreenBody sx={{ flex: 1 }}>
        {alert && (
          <InlineAlert severity={alert.severity ?? 'error'} title={alert.title}>
            {alert.message}
          </InlineAlert>
        )}
        <PaymentPanel
          methods={methods}
          value={`pm-${method}`}
          onChange={(id) => onMethod(wireMethod(id))}
          lines={booking.lines}
          total={booking.total}
          status="pending"
          secureFields={secureFields}
        />
      </ScreenBody>
      <BottomActionBar>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
          <Button fullWidth loading={action.loading} disabled={action.disabled} startIcon={method === 'card' ? <LockOutlined /> : undefined} onClick={action.onClick}>
            {action.label}
          </Button>
          <Button variant="quiet" fullWidth disabled={action.loading} onClick={onLater}>
            {t.later}
          </Button>
        </Box>
      </BottomActionBar>
    </ScreenRoot>
  );
}

interface CardProps {
  bookingId: string;
  booking: BookingDetail;
  onMethod: (m: WireMethod) => void;
  onLater: () => void;
  onPaid: () => void;
}

/** Lives inside <Elements>: confirms the PaymentIntent with the card typed in the PaymentElement. */
function CardPayment({ bookingId, booking, onMethod, onLater, onPaid }: CardProps) {
  const t = useT(messages);
  const api = useT(apiMessages);
  const locale = useLocale();
  const stripe = useStripe();
  const elements = useElements();
  const [paying, setPaying] = useState(false);
  const [alert, setAlert] = useState<ViewProps['alert']>();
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
      else setAlert({ title: alertFor(e, api).title, message: alertFor(e, api).message });
    } finally {
      setPaying(false);
    }
  }, [stripe, elements, paying, bookingId, onPaid, t, api]);

  return (
    <PaymentView
      booking={booking}
      method="card"
      onMethod={onMethod}
      onLater={onLater}
      alert={alert}
      secureFields={<PaymentElement options={{ layout: 'tabs', defaultValues: { billingDetails: { address: { country: 'US' } } } }} onReady={() => setReady(true)} />}
      action={{ label: t.payNow(formatMoney(booking.total, locale)), onClick: pay, loading: paying, disabled: !stripe || !elements || !ready }}
    />
  );
}

/**
 * Pago (after "Confirmar reserva" with a card): opens the PaymentIntent through the API, shows Stripe's PaymentElement
 * inside PaymentPanel and confirms in place. Switching to Zelle/cash confirms the booking with the payment pending.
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
  const [method, setMethod] = useState<WireMethod>('card');
  const [attempt, setAttempt] = useState<{ state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: PaymentAttempt }>({ state: 'loading' });
  const [tries, setTries] = useState(0);
  const [offline, setOffline] = useState<{ confirming: boolean; message?: string }>({ confirming: false });
  const stripeKey = attempt.state === 'ready' ? attempt.data.publishableKey : null;
  const stripePromise = useMemo(() => (attempt.state === 'ready' ? getStripe(stripeKey) : null), [attempt.state, stripeKey, tries]);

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
  const later = useCallback(() => nav.reset('bookings'), [nav]);
  const payable = booking?.status === 'pending_confirmation' && booking.payment.status !== 'paid';

  // A booking that is already confirmed/paid has nothing to pay: show its confirmation.
  useEffect(() => {
    if (booking && !payable && booking.status !== 'cancelled') done();
  }, [booking, payable, done]);

  // Online method: open (or reuse) the PaymentIntent and get its client secret.
  useEffect(() => {
    if (!bookingId || !payable || !isOnline(method)) return;
    let alive = true;
    setAttempt({ state: 'loading' });
    createPayment(bookingId, method).then(
      (data) => alive && setAttempt(data.clientSecret ? { state: 'ready', data } : { state: 'error', message: api.generic }),
      (e) => alive && setAttempt({ state: 'error', message: alertFor(e, api).message }),
    );
    return () => {
      alive = false;
    };
  }, [bookingId, payable, method, tries, api]);

  const confirmOffline = useCallback(async () => {
    if (!bookingId) return;
    setOffline({ confirming: true });
    try {
      await createPayment(bookingId, method);
      done();
    } catch (e) {
      if (e instanceof ApiError && e.statusCode === 409) return done();
      setOffline({ confirming: false, message: alertFor(e, api).message });
    }
  }, [bookingId, method, done, api]);

  if (status === 'loading') return <ScreenSkeleton kind="form" />;
  if (status === 'error' || !detail) {
    return (
      <ScreenRoot>
        <BookingTopBar title={t.title} step={3} onBack={later} />
        <ScreenBody>
          <InlineAlert
            severity="error"
            title={t.loadErrorTitle}
            action={
              <Button variant="quiet" size="sm" onClick={reload}>
                {t.retry}
              </Button>
            }
          >
            {api.generic}
          </InlineAlert>
        </ScreenBody>
      </ScreenRoot>
    );
  }
  if (!payable) {
    return (
      <PaymentView booking={detail} method={method} onMethod={setMethod} onLater={later} alert={{ message: t.notPending }} action={{ label: t.payNow(formatMoney(detail.total, locale)), onClick: later, loading: false, disabled: true }} />
    );
  }

  const switchMethod = (m: WireMethod) => {
    setOffline({ confirming: false });
    setMethod(m);
  };
  const retryButton = (
    <Button variant="quiet" size="sm" onClick={() => setTries((n) => n + 1)}>
      {t.retry}
    </Button>
  );

  if (isOnline(method)) {
    if (attempt.state === 'ready' && stripePromise) {
      return (
        <Elements key={attempt.data.clientSecret} stripe={stripePromise} options={{ clientSecret: attempt.data.clientSecret ?? undefined, appearance, locale }}>
          <CardPayment bookingId={bookingId!} booking={detail} onMethod={switchMethod} onLater={later} onPaid={done} />
        </Elements>
      );
    }
    return (
      <PaymentView
        booking={detail}
        method={method}
        onMethod={switchMethod}
        onLater={later}
        alert={attempt.state === 'error' ? { title: t.loadErrorTitle, message: attempt.message } : undefined}
        secureFields={
          attempt.state === 'error' ? (
            <Box>{retryButton}</Box>
          ) : (
            <SkeletonGroup label={t.cardsLoading}>
              <SkeletonText lines={3} />
            </SkeletonGroup>
          )
        }
        action={{ label: t.payNow(formatMoney(detail.total, locale)), onClick: () => {}, loading: false, disabled: true }}
      />
    );
  }

  const methodName = methods.find((m) => m.id === `pm-${method}`)?.label[locale] ?? '';
  return (
    <PaymentView
      booking={detail}
      method={method}
      onMethod={switchMethod}
      onLater={later}
      alert={offline.message ? { title: t.loadErrorTitle, message: offline.message } : { severity: 'info', message: method === 'zelle' ? t.offlineZelle : t.offlineCash }}
      action={{ label: t.confirmWith(methodName), onClick: confirmOffline, loading: offline.confirming, disabled: false }}
    />
  );
}
