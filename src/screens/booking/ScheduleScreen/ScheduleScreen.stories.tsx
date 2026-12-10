import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScheduleScreen } from './ScheduleScreen';

const meta = {
  title: 'Pantallas/Reserva/02 Cuándo',
  component: ScheduleScreen,
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
    device: { statusBar: 'auto' },
    docs: { description: { component: 'Usa el día real: el primer horario disponible (horario comercial de Miami, 2 h de anticipación, domingos cerrado) ya viene elegido.' } },
  },
} satisfies Meta<typeof ScheduleScreen>;
export default meta;

export const Predeterminado: StoryObj<typeof meta> = { name: 'Primer horario ya elegido' };
