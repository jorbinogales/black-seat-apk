import type { Meta, StoryObj } from '@storybook/react-vite';
import { getBookingDetail } from '../../../mocks/bookings';
import { BookingConfirmedScreen } from './BookingConfirmedScreen';

const meta = {
  title: 'Pantallas/Reserva/05 Reserva confirmada',
  component: BookingConfirmedScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof BookingConfirmedScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Predeterminado: Story = { name: 'Pagar en sitio (BS-24117)' };
export const Towing: Story = { name: 'Towing (BS-24120)', args: { booking: getBookingDetail('BS-24120') } };
export const Procesando: Story = { name: 'Tarjeta: procesando el pago', args: { booking: { ...getBookingDetail('BS-24117'), status: 'pending_confirmation' }, paymentState: 'processing' } };
