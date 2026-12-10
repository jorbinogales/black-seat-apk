import type { Meta, StoryObj } from '@storybook/react-vite';
import { emptyConfirmValues } from '../../../app/bookingModel';
import { StaticAddressPicker } from '../../../components/address/AddressPicker/StaticAddressPicker';
import { ConfirmBookingScreen } from './ConfirmBookingScreen';

const meta = {
  title: 'Pantallas/Reserva/03 Confirmar',
  component: ConfirmBookingScreen,
  tags: ['!autodocs'],
  // The stories use a drawn map and fixed search results: no location prompt, no network.
  args: { addressPicker: StaticAddressPicker },
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof ConfirmBookingScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

const detailing = { unit: 'detailing', packageId: 'det-premium', date: '2026-12-14', time: '10:00' };
const remembered = { ...emptyConfirmValues, photo: '/photos/detailing-showroom.jpg', centerId: 'c-doral', address: { line1: '7845 NW 36th St', city: 'Doral', zip: '33166', lat: 25.8103, lng: -80.3406 } };

export const Recordado: Story = {
  name: 'Detailing con datos recordados (un toque)',
  args: { params: detailing, initial: remembered },
};
export const PrimeraVez: Story = {
  name: 'Primera vez (sin foto)',
  args: { params: detailing, initial: emptyConfirmValues },
};
export const PersonalWashing: Story = {
  name: 'Personal Washing',
  args: { params: { unit: 'personal-washing', packageId: 'wash-complete', date: '2026-12-14', time: '09:00' }, initial: remembered },
};
export const Towing: Story = {
  name: 'Towing',
  args: { params: { unit: 'towing', packageId: 'tow-local', date: '2026-12-14', time: '08:00' }, initial: { ...remembered, yardId: 'copart-medley', lot: '04217753', code: '0093', method: 'card' } },
};
export const FaltaFoto: Story = {
  name: 'La API no guardó la foto',
  parameters: { docs: { description: { story: 'Si la API rechaza la foto, la reserva vuelve con este aviso y el usuario toma otra.' } } },
  args: {
    params: detailing,
    initial: remembered,
    alert: { title: 'No pudimos guardar la foto', message: 'Toma otra foto del vehículo e inténtalo de nuevo.' },
  },
};
export const Confirmando: Story = { args: { params: detailing, initial: remembered, confirming: true } };
