import type { Meta, StoryObj } from '@storybook/react-vite';
import { StaticArrivalMap } from '../../../components/address/ArrivalMap/StaticArrivalMap';
import { getBookingDetail } from '../../../mocks/bookings';
import { getPaymentMethod } from '../../../mocks/catalog';
import { BookingDetailScreen } from './BookingDetailScreen';

const meta = {
  title: 'Pantallas/Reservas/02 Detalle',
  component: BookingDetailScreen,
  tags: ['!autodocs'],
  // Stories use a made-up route: no location prompt and no routing service.
  args: { arrivalMap: StaticArrivalMap },
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof BookingDetailScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

const base = { ...getBookingDetail('BS-24117'), vehiclePhoto: '/photos/detailing-sedan.jpg' };
export const Predeterminado: Story = { name: 'Detailing: foto del vehículo y «Cómo llegar»', args: { booking: base } };
export const SinFoto: Story = { name: 'Reserva de ejemplo sin foto (vehículo descrito)', args: { booking: getBookingDetail('BS-24117') } };
export const PagoPendiente: Story = {
  name: 'Tarjeta pendiente: «Pagar»',
  args: { booking: { ...base, status: 'pending_confirmation', paymentMethod: getPaymentMethod('pm-card'), payment: { status: 'pending', methodId: 'pm-card' } }, onPay: () => {} },
};
const towing = getBookingDetail('BS-24120');
export const Towing: Story = {
  name: 'Towing (BS-24120): foto y ubicación elegida',
  args: { booking: { ...towing, vehiclePhoto: '/photos/tow-road-suv.jpg', address: towing.address && { ...towing.address, lat: 25.8103, lng: -80.3406 } } },
};
export const Completada: Story = { args: { booking: getBookingDetail('BS-24090') } };
