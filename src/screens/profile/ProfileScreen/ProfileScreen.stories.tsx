import type { Meta, StoryObj } from '@storybook/react-vite';
import { ProfileScreen } from './ProfileScreen';

const meta = {
  title: 'Pantallas/Perfil/01 Perfil',
  component: ProfileScreen,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', device: { statusBar: 'auto' } },
} satisfies Meta<typeof ProfileScreen>;
export default meta;

export const Predeterminado: StoryObj<typeof meta> = { name: 'Predeterminado', render: () => <ProfileScreen /> };
export const ConAyuda: StoryObj<typeof meta> = {
  name: 'Con Ayuda por WhatsApp',
  parameters: { docs: { description: { story: 'Con `VITE_SUPPORT_WHATSAPP` configurado aparece la fila Ayuda, que abre el chat de WhatsApp (número ficticio 555).' } } },
  render: () => <ProfileScreen helpHref="https://wa.me/13055550100" />,
};
export const CerrarSesion: StoryObj<typeof meta> = { name: 'Cerrar sesión', render: () => <ProfileScreen signOutOpen /> };
