import LockOutlined from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import { isPayable } from '../../../app/bookingModel';
import { useNav } from '../../../app/nav';
import { PaymentPanel } from '../../../blacksix/PaymentPanel/PaymentPanel';
import { auctionLabel, formatDateLong } from '../../../blacksix/shared/format';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { formatAddress } from '../../../components/address/LocationCard/LocationCard';
import { StatusBadge } from '../../../components/data-display/StatusBadge/StatusBadge';
import { formatSlotTime } from '../../../components/date-time/TimeSlot/TimeSlot';
import { KeyValue, KeyValueList } from '../../../components/layout/KeyValue/KeyValue';
import { TopBar } from '../../../components/navigation/TopBar/TopBar';
import { vehicleName, type BookingDetail } from '../../../domain/booking';
import { unitMeta } from '../../../domain/units';
import { formatMoney } from '../../../i18n/format';
import { useLocale, useT } from '../../../i18n/locale';
import { getBookingDetail } from '../../../mocks/bookings';
import { ScreenBody, ScreenRoot } from '../../profile/ui';

const messages = {
  es: {
    title: 'Tu reserva',
    status: 'Estado',
    service: 'Servicio',
    when: 'Fecha y hora',
    place: 'Lugar',
    delivery: 'Entrega',
    vehicle: 'Vehículo',
    yard: 'Subasta',
    lot: 'Lote',
    code: 'Código de recogida',
    pay: (amount: string) => `Pagar ${amount}`,
  },
  en: {
    title: 'Your booking',
    status: 'Status',
    service: 'Service',
    when: 'Date and time',
    place: 'Place',
    delivery: 'Delivery',
    vehicle: 'Vehicle',
    yard: 'Auction',
    lot: 'Lot',
    code: 'Pickup code',
    pay: (amount: string) => `Pay ${amount}`,
  },
};

export interface BookingDetailScreenProps {
  /** Storybook falls back to the mock BS-24117. */
  booking?: BookingDetail;
  /** Opens the card payment. Shown only while a card payment is pending. */
  onPay?: () => void;
}

/**
 * Detalle de reserva: status, the booking data, the total and the receipt inline (method, reference, breakdown).
 * "Pagar" appears only while a card payment is pending. No cancel: the API has no cancel endpoint yet.
 */
export function BookingDetailScreen({ booking, onPay }: BookingDetailScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const b = booking ?? getBookingDetail('BS-24117');
  const place = b.center ? `${b.center.name} · ${formatAddress(b.center.address)}` : b.address ? formatAddress(b.address) : '';
  const payable = isPayable(b);

  return (
    <ScreenRoot>
      <TopBar title={t.title} subtitle={b.id} onBack={nav.back} />
      <ScreenBody gap={7} sx={{ flex: 1 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }} aria-label={t.status} role="group">
          <StatusBadge dimension="booking" status={b.status} />
          {b.status !== 'cancelled' && <StatusBadge dimension="assignment" status={b.assignment.status} long />}
        </Box>
        <KeyValueList>
          <KeyValue label={t.service} value={`${unitMeta[b.unit].name} · ${b.package.name[locale]}`} />
          <KeyValue label={t.when} value={`${formatDateLong(b.date, locale)} · ${formatSlotTime(b.time, locale)}`} />
          {place && <KeyValue label={b.auction ? t.delivery : t.place} value={place} />}
          <KeyValue label={t.vehicle} value={vehicleName(b.vehicle, locale)} />
          {b.auction && <KeyValue label={t.yard} value={b.yard ? b.yard.name : auctionLabel[b.auction.auction]} />}
          {b.auction && <KeyValue label={t.lot} value={b.auction.lot} tabular />}
          {b.auction && <KeyValue label={t.code} value={b.auction.code} tabular />}
        </KeyValueList>
        <PaymentPanel mode="receipt" methods={[b.paymentMethod]} value={b.paymentMethod.id} lines={b.lines} total={b.total} status={b.payment.status} reference={b.payment.reference} />
      </ScreenBody>
      {payable && onPay && (
        <BottomActionBar>
          <Button fullWidth startIcon={<LockOutlined />} onClick={onPay}>
            {t.pay(formatMoney(b.total, locale))}
          </Button>
        </BottomActionBar>
      )}
    </ScreenRoot>
  );
}
