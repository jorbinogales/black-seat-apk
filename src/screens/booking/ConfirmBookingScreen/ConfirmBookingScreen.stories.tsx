import type { Meta, StoryObj } from '@storybook/react-vite';
import { emptyConfirmValues } from '../../../app/bookingModel';
import { ConfirmBookingScreen } from './ConfirmBookingScreen';

const meta = {
  title: 'Pantallas/Reserva/03 Confirmar',
  component: ConfirmBookingScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof ConfirmBookingScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

const detailing = { unit: 'detailing', packageId: 'det-premium', date: '2026-12-14', time: '10:00' };
const remembered = { ...emptyConfirmValues, kind: 'suv' as const, details: 'Toyota RAV4 2022', centerId: 'c-doral', address: { line1: '7845 NW 36th St', city: 'Doral', zip: '33166' } };

export const Recordado: Story = {
  name: 'Detailing con datos recordados (un toque)',
  args: { params: detailing, initial: remembered },
};
export const PrimeraVez: Story = {
  name: 'Primera vez',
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
export const FaltaVehiculo: Story = {
  name: 'La API pide marca, modelo y año',
  parameters: { docs: { description: { story: 'Mientras la API exija year/make/model, una reserva sin «Marca y modelo» vuelve con este error y el campo se abre solo.' } } },
  args: {
    params: detailing,
    initial: { ...remembered, details: '' },
    alert: { title: 'Necesitamos la marca, el modelo y el año', message: 'Por ahora el sistema los pide para reservar. Escríbelos en «Marca y modelo»; los recordamos para la próxima vez.' },
    vehicleError: 'Escribe marca, modelo y año. Por ejemplo: Toyota Corolla 2019.',
  },
};
export const Confirmando: Story = { args: { params: detailing, initial: remembered, confirming: true } };
