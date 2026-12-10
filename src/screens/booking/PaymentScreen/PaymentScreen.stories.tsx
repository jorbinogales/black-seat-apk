import type { Meta, StoryObj } from '@storybook/react-vite';
import { PaymentScreen } from './PaymentScreen';

const meta = {
  title: 'Pantallas/Reserva/04 Pago con tarjeta',
  component: PaymentScreen,
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
    device: { statusBar: 'auto' },
    docs: { description: { component: 'Solo con «Tarjeta». En la app el recuadro seguro lo ocupa el PaymentElement de Stripe; aquí se ve dónde se monta.' } },
  },
} satisfies Meta<typeof PaymentScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Predeterminado: Story = {};
export const Pagando: Story = { args: { paying: true } };
export const Rechazada: Story = {
  name: 'Tarjeta rechazada',
  args: { alert: { title: 'No pudimos cobrar tu tarjeta', message: 'Tu tarjeta fue rechazada. No se hizo ningún cargo. Revisa los datos o prueba con otra tarjeta.' } },
};
