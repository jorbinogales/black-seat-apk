import type { Meta, StoryObj } from '@storybook/react-vite';
import { BookingsScreen } from './BookingsScreen';

const meta = {
  title: 'Pantallas/Reservas/01 Reservas',
  component: BookingsScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof BookingsScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Predeterminado: Story = { name: 'Próximas e historial' };
export const Vacio: Story = { name: 'Sin reservas', args: { bookings: [] } };
export const Cargando: Story = { args: { state: 'loading' } };
export const ConError: Story = { name: 'Con error', args: { state: 'error', onRetry: () => {} } };
