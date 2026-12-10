import type { Meta, StoryObj } from '@storybook/react-vite';
import { getBookingDetail } from '../../../mocks/bookings';
import { getPaymentMethod } from '../../../mocks/catalog';
import { BookingDetailScreen } from './BookingDetailScreen';

const meta = {
  title: 'Pantallas/Reservas/02 Detalle',
  component: BookingDetailScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof BookingDetailScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

const base = getBookingDetail('BS-24117');
export const Predeterminado: Story = { name: 'Confirmada, pago en sitio pendiente' };
export const PagoPendiente: Story = {
  name: 'Tarjeta pendiente: «Pagar»',
  args: { booking: { ...base, status: 'pending_confirmation', paymentMethod: getPaymentMethod('pm-card'), payment: { status: 'pending', methodId: 'pm-card' } }, onPay: () => {} },
};
export const Towing: Story = { name: 'Towing (BS-24120)', args: { booking: getBookingDetail('BS-24120') } };
export const Completada: Story = { args: { booking: getBookingDetail('BS-24090') } };
