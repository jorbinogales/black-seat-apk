import LockOutlined from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ComponentType } from 'react';
import { isPayable } from '../../../app/bookingModel';
import { ConnectedArrivalMap, type ConnectedArrivalMapProps } from '../../../app/ConnectedArrivalMap';
import { useNav } from '../../../app/nav';
import { PaymentPanel } from '../../../blacksix/PaymentPanel/PaymentPanel';
import { auctionLabel, formatDateLong } from '../../../blacksix/shared/format';
import { BottomActionBar } from '../../../components/actions/BottomActionBar/BottomActionBar';
import { Button } from '../../../components/actions/Button/Button';
import { formatAddress } from '../../../components/address/LocationCard/LocationCard';
import { StatusBadge } from '../../../components/data-display/StatusBadge/StatusBadge';
import { formatSlotTime } from '../../../components/date-time/TimeSlot/TimeSlot';
import { KeyValue, KeyValueList } from '../../../components/layout/KeyValue/KeyValue';
import { Media } from '../../../components/layout/Media/Media';
import { TopBar } from '../../../components/navigation/TopBar/TopBar';
import type { BookingDetail } from '../../../domain/booking';
import { unitMeta } from '../../../domain/units';
import { formatMoney } from '../../../i18n/format';
import { useLocale, useT } from '../../../i18n/locale';
import { getBookingDetail } from '../../../mocks/bookings';
import { vehicleName } from '../../../mocks/people';
import { bs } from '../../../theme/theme';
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
    vehiclePhoto: 'Foto de tu vehículo',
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
    vehiclePhoto: 'Photo of your vehicle',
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
  /** The map block ("Cómo llegar" / "Ubicación"). The app uses the one wired to the phone's location; stories swap it. */
  arrivalMap?: ComponentType<ConnectedArrivalMapProps>;
}

/**
 * Detalle de reserva: status, the booking data, the total and the receipt inline (method, reference, breakdown).
 * "Pagar" appears only while a card payment is pending. No cancel: the API has no cancel endpoint yet.
 */
export function BookingDetailScreen({ booking, onPay, arrivalMap: Arrival = ConnectedArrivalMap }: BookingDetailScreenProps) {
  const t = useT(messages);
  const locale = useLocale();
  const nav = useNav();
  const b = booking ?? getBookingDetail('BS-24117');
  const place = b.center ? `${b.center.name} · ${formatAddress(b.center.address)}` : b.address ? formatAddress(b.address) : '';
  const payable = isPayable(b);
  // Detailing: the customer goes to the center. Personal Washing and Towing: the crew comes to the chosen address.
  const spot = b.center?.address ?? b.address;
  const destination = spot?.lat !== undefined && spot.lng !== undefined ? { lat: spot.lat, lng: spot.lng, label: b.center?.name ?? formatAddress(spot) } : null;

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
          {!b.vehiclePhoto && b.vehicle && <KeyValue label={t.vehicle} value={vehicleName(b.vehicle)} />}
          {b.auction && <KeyValue label={t.yard} value={b.yard ? b.yard.name : auctionLabel[b.auction.auction]} />}
          {b.auction && <KeyValue label={t.lot} value={b.auction.lot} tabular />}
          {b.auction && <KeyValue label={t.code} value={b.auction.code} tabular />}
        </KeyValueList>
        {b.vehiclePhoto && (
          <Box component="section" aria-label={t.vehicle} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography variant="label" component="h2" sx={{ color: bs.text.secondary }}>
              {t.vehicle}
            </Typography>
            <Box sx={{ maxWidth: 280 }}>
              <Media src={b.vehiclePhoto} alt={t.vehiclePhoto} ratio="4:3" radius="lg" />
            </Box>
          </Box>
        )}
        {destination && <Arrival destination={destination} mode={b.center ? 'directions' : 'place'} />}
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
