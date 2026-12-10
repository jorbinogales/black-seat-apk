import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { useT } from '../../../i18n/locale';
import { componentDocs } from '../../../storybook/docSpec';
import { bs } from '../../../theme/theme';
import { layout } from '../../../theme/tokens';
import { BottomNav } from './BottomNav';

const m = {
  es: { client: 'Inicio del cliente' },
  en: { client: 'Customer home' },
};

function NavDemo() {
  const t = useT(m);
  const [value, setValue] = useState('home');
  return (
    <>
      <Box sx={{ pt: `calc(${layout.safeAreaTop} + 24px)`, px: `${layout.gutter.mobile}px`, flex: 1 }}>
        <Typography variant="h1">{t.client}</Typography>
        <Typography variant="body2" sx={{ color: bs.text.secondary, mt: 2 }}>
          {value}
        </Typography>
      </Box>
      <BottomNav value={value} onChange={setValue} badges={{ bookings: 1 }} />
    </>
  );
}

const meta = {
  title: 'Componentes/Navegación móvil/Navegación inferior',
  component: BottomNav,
  args: { value: 'home' },
  parameters: {
    layout: 'fullscreen',
    device: {},
    docs: {
      description: {
        component: componentDocs({
          purpose: 'Cambia entre las tres secciones principales de la app del cliente.',
          anatomy: ['**Barra** elevada con borde superior', '**Destinos** (3): icono + etiqueta siempre visibles', '**Píldora activa** naranja suave detrás del icono', '**Insignia** de punto o contador (opcional)', '**Relleno inferior** del área segura'],
          props: [
            'Destinos del MVP: Inicio · Reservas · Perfil.',
            '`badges` añade insignias sin redefinir los destinos: `{ bookings: 1 }`. `destinations` permite una lista propia; `useNavDestinations()` devuelve los destinos traducidos.',
          ],
          states: ['Reposo: icono de contorno y `text.secondary`.', 'Activo: icono relleno, etiqueta en `text.primary` 700 y píldora `selection.bg`.', 'Foco visible: anillo interior.', 'Presionado: sin onda (ripple desactivado en todo el sistema).'],
          tokens: [
            ['Fondo', 'surface.raised'],
            ['Borde superior', 'border.subtle'],
            ['Inactivo', 'text.secondary'],
            ['Activo', 'text.primary · selection.bg (píldora)'],
            ['Insignia', 'brand.primary · action.primary.fg'],
            ['Altura', 'layout.bottomNavHeight (64 px) + layout.safeAreaBottom'],
          ],
          responsive: ['Móvil y tableta.', 'Etiquetas cortas por diseño; caben a 320 px.', 'Se oculta cuando el teclado está abierto en flujos de formulario (la pantalla decide no renderizarla).'],
          a11y: ['`<nav aria-label="Navegación principal">`; el destino activo lleva `aria-current="page"`.', 'El estado activo cambia forma (icono relleno + píldora) y peso, no solo color.', 'Las insignias numéricas deben acompañarse de texto en la pantalla destino.'],
          content: [
            ['Inicio · Reservas · Perfil', 'Home · Bookings · Profile'],
          ],
          example: '**Cliente** con una reserva pendiente de pago en Reservas.',
        }),
      },
    },
  },
} satisfies Meta<typeof BottomNav>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Client: Story = { name: 'Cliente', render: () => <NavDemo /> };
