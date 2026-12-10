import type { Meta, StoryObj } from '@storybook/react-vite';
import { componentDocs } from '../../../storybook/docSpec';
import { ArrivalMap } from './ArrivalMap';

const doral = { lat: 25.7954, lng: -80.3358, label: 'Black Seat Doral' };
const origin = { lat: 25.8103, lng: -80.3406 };
const route = { distance: 9100, duration: 960, line: [[-80.3406, 25.8103], [-80.3358, 25.8], [-80.3358, 25.7954]] as [number, number][] };

const meta = {
  title: 'Componentes/Direcciones/Cómo llegar',
  component: ArrivalMap,
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose: 'Sección del detalle de reserva: en Detailing el mapa del centro con la ruta desde el cliente, distancia y tiempo; en Personal Washing y Towing, el mapa de la dirección elegida. Siempre ofrece «Abrir en mi app de mapas». Las historias necesitan red para las teselas.',
          anatomy: ['**Título** («Cómo llegar» / «Ubicación»)', '**Mapa** con marcadores y ruta', '**Distancia y tiempo** en texto', '**Aviso** (calculando, sin permiso, sin ruta)', '**Abrir en mi app de mapas**', '**Atribución**'],
          props: ['Presentacional: `ConnectedArrivalMap` (app) pide la ubicación y calcula la ruta con OSRM.', '`mode="place"` no pide ubicación ni dibuja ruta.'],
          states: ['Calculando · lista · ruta no disponible · ubicación denegada · sin mapa'],
          tokens: [['Título', 'typeScale.h4'], ['Resumen', 'typeScale.label, cifras tabulares'], ['Avisos', 'text.secondary']],
          responsive: ['El mapa ocupa el ancho (1.4:1); dos dedos para moverlo dentro de la página.'],
          a11y: ['Sección con nombre; distancia y tiempo también en texto, no solo en el mapa.', 'El botón abre la app de mapas del teléfono (`geo:`), también en Android.'],
          content: [['Cómo llegar · Ubicación', 'How to get there · Location'], ['12 min · 5.7 mi en auto', '5.7 mi · 16 min by car']],
          example: '**Ruta lista** muestra Black Seat Doral desde el norte de Doral.',
        }),
      },
    },
  },
} satisfies Meta<typeof ArrivalMap>;
export default meta;
type Story = StoryObj<typeof meta>;

export const RutaLista: Story = { name: 'Detailing: ruta lista', args: { destination: doral, origin, mode: 'directions', route, routeState: 'ready' } };
export const Calculando: Story = { name: 'Detailing: calculando', args: { destination: doral, mode: 'directions', routeState: 'loading' } };
export const SinPermiso: Story = { name: 'Detailing: ubicación denegada', args: { destination: doral, mode: 'directions', locationProblem: 'denied' } };
export const RutaFallida: Story = { name: 'Detailing: ruta no disponible', args: { destination: doral, origin, mode: 'directions', routeState: 'failed' } };
export const Lugar: Story = { name: 'Personal Washing / Towing: ubicación elegida', args: { destination: { ...origin, label: '7845 NW 36th St, Doral, FL 33166' }, mode: 'place' } };
