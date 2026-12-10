import type { Meta, StoryObj } from '@storybook/react-vite';
import { HomeScreen } from './HomeScreen';

const meta = {
  title: 'Pantallas/Inicio/01 Inicio',
  component: HomeScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', device: { statusBar: 'light' } },
} satisfies Meta<typeof HomeScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Predeterminado: Story = { name: 'Con próxima cita' };
export const SinCita: Story = { name: 'Sin reservas', args: { next: null } };
export const Cargando: Story = { args: { loadingNext: true } };
