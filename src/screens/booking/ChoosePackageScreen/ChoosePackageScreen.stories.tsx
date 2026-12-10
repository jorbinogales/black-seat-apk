import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChoosePackageScreen } from './ChoosePackageScreen';

const meta = {
  title: 'Pantallas/Reserva/01 Paquete',
  component: ChoosePackageScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof ChoosePackageScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Detailing: Story = { name: 'Detailing (más elegido ya seleccionado)', args: { unit: 'detailing' } };
export const PersonalWashing: Story = { name: 'Personal Washing', args: { unit: 'personal-washing' } };
export const Towing: Story = { name: 'Towing', args: { unit: 'towing' } };
