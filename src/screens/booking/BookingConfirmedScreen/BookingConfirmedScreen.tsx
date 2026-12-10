import Box from '@mui/material/Box';
import { useNav } from '../../../app/nav';
import { formatDateLong } from '../../../blacksix/shared/format';
import { Button } from '../../../components/actions/Button/Button';
import { formatAddress } from '../../../components/address/LocationCard/LocationCard';
import { IdentifierBlock } from '../../../components/data-display/IdentifierBlock/IdentifierBlock';
import { formatSlotTime } from '../../../components/date-time/TimeSlot/TimeSlot';
import { InlineAlert } from '../../../components/feedback/InlineAlert/InlineAlert';
import { KeyValue, KeyValueList } from '../../../components/layout/KeyValue/KeyValue';
import { SuccessState } from '../../../components/screen-states/SuccessState/SuccessState';
import type { BookingDetail } from '../../../domain/booking';
import { unitMeta } from '../../../domain/units';
import { useLocale, useT } from '../../../i18n/locale';
import { getBookingDetail } from '../../../mocks/bookings';
import { layout } from '../../../theme/tokens';
import { ScreenRoot } from '../ui';

const messages = {
  es: {
    title: 'Reserva confirmada',
    titlePending: 'Recibimos tu reserva',
    body: (service: string) => `Tu ${service} quedó reservado. Te avisamos cuando asignemos a tu profesional.`,
    bodyPending: (service: string) => `Tu ${service} queda confirmado en cuanto se acredite el pago.`,
    id: 'Número de reserva',
    when: 'Fecha y hora',
    place: 'Lugar',
    delivery: 'Entrega',
    view: 'Ver mi reserva',
    home: 'Ir al inicio',
    processingTitle: 'Procesando tu pago',
    processingBody: 'Estamos esperando la confirmación del pago. Suele tardar unos segundos; esta pantalla se actualiza sola.',
    delayedTitle: 'La confirmación del pago está tardando',
    delayedBody: 'Tu reserva está registrada y el pago se está procesando. No pagues de nuevo: verás el estado en Reservas apenas se confirme.',
  },
  en: {
    title: 'Booking confirmed',
    titlePending: 'We got your booking',
    body: (service: string) => `Your ${service} is booked. We will tell you when we assign your professional.`,
    bodyPending: (service: string) => `Your ${service} is confirmed as soon as the payment clears.`,
    id: 'Booking number',
    when: 'Date and time',
    place: 'Place',
    delivery: 'Delivery',
    view: 'View my booking',
    home: 'Go to home',
    processingTitle: 'Processing your payment',
    processingBody: 'We are waiting for the payment confirmation. It usually takes a few seconds; this screen updates by itself.',
    delayedTitle: 'Payment confirmation is taking longer',
    delayedBody: 'Your booking is registered and the payment is being processed. Do not pay again: you will see the status in Bookings as soon as it is confirmed.',
  },
};

export interface BookingConfirmedScreenProps {
  /** The booking just created. Storybook falls back to the mock BS-24117. */
  booking?: BookingDetail;
  /** A card payment was sent and the booking is not confirmed yet: `processing` while we wait, `delayed` once we gave up waiting. */
  paymentState?: 'processing' | 'delayed';
}

/** Confirmación: reference BS-xxxx, date, time and place, then "Ver mi reserva" or "Ir al inicio". */
export function BookingConfirmedScreen({ booking, paymentState }: BookingConfirmedScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const b = booking ?? getBookingDetail('BS-24117');
  const service = `${unitMeta[b.unit].name} ${b.package.name[locale]}`;
  const confirmed = b.status === 'confirmed';
  const place = b.center ? `${b.center.name} · ${formatAddress(b.center.address)}` : b.address ? formatAddress(b.address) : '';
  const view = () => {
    nav.reset('bookings');
    nav.go('booking-detail', { bookingId: b.serverId ?? b.id });
  };

  return (
    <ScreenRoot sx={{ pt: `calc(${layout.safeAreaTop} + 24px)` }}>
      <SuccessState
        title={confirmed ? t.title : t.titlePending}
        description={(confirmed ? t.body : t.bodyPending)(service)}
        primaryAction={
          <Button fullWidth onClick={view}>
            {t.view}
          </Button>
        }
        secondaryAction={
          <Button variant="quiet" fullWidth onClick={() => nav.reset('home')}>
            {t.home}
          </Button>
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 5, textAlign: 'left', width: '100%' }}>
          {paymentState && (
            <InlineAlert severity={paymentState === 'processing' ? 'info' : 'warning'} title={paymentState === 'processing' ? t.processingTitle : t.delayedTitle}>
              {paymentState === 'processing' ? t.processingBody : t.delayedBody}
            </InlineAlert>
          )}
          <IdentifierBlock label={t.id} value={b.id} copyable />
          <KeyValueList>
            <KeyValue label={t.when} value={`${formatDateLong(b.date, locale)} · ${formatSlotTime(b.time, locale)}`} />
            {place && <KeyValue label={b.auction ? t.delivery : t.place} value={place} />}
          </KeyValueList>
        </Box>
      </SuccessState>
    </ScreenRoot>
  );
}
