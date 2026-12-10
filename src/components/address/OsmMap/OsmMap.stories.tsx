import type { Meta, StoryObj } from '@storybook/react-vite';
import { componentDocs } from '../../../storybook/docSpec';
import { OsmMap } from './OsmMap';

const doral = { lat: 25.7954, lng: -80.3358 };
const route: [number, number][] = [[-80.3406, 25.8103], [-80.3358, 25.8], [-80.3358, 25.7954]];

const meta = {
  title: 'Componentes/Direcciones/Mapa real',
  component: OsmMap,
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose: 'Mapa real (MapLibre GL con teselas vectoriales de OpenFreeMap, datos de OpenStreetMap, sin API key). Muestra marcadores y una ruta, y en modo selector deja el pin fijo al centro. Estas historias necesitan red.',
          anatomy: ['**Mapa** con atribución visible', '**Marcadores** (lugar naranja, tú azul)', '**Ruta** (línea naranja con borde)', '**Pin central** (modo selector)'],
          props: ['`recenterKey`: cambia el número para volar a `center`. `onMoveEnd` solo se llama cuando la persona mueve el mapa (no al recentrar).', '`onUnavailable`: sin WebGL o sin red el padre muestra su respaldo.', 'Pesado: impórtalo con `LazyOsmMap`.'],
          states: ['Cargando · listo · modo selector · ruta · sin red (onUnavailable)'],
          tokens: [['Marcador', 'brand.primary · status.info.solid · surface.canvas (borde)'], ['Ruta', 'brand.primary · surface.canvas (contorno)'], ['Marco', 'border.subtle · radius.lg']],
          responsive: ['Ocupa el ancho; la altura sale de `ratio`. `cooperativeGestures` pide dos dedos para mover el mapa dentro de una página larga.'],
          a11y: ['Región con nombre; los marcadores son imágenes con etiqueta.', 'La misma información siempre está en texto fuera del mapa (dirección, distancia y tiempo).'],
          content: [['Mapa para elegir dónde es el servicio', 'Map to choose where the service takes place']],
          example: '**Ruta al centro** dibuja Doral con una ruta de ejemplo.',
        }),
      },
    },
  },
} satisfies Meta<typeof OsmMap>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Selector: Story = { name: 'Selector (pin al centro)', args: { label: 'Mapa', center: doral, centerPin: true, ratio: 1.3 } };
export const RutaAlCentro: Story = {
  name: 'Ruta al centro',
  args: { label: 'Mapa: Black Seat Doral', center: doral, ratio: 1.4, fit: true, markers: [{ id: 'd', ...doral, label: 'Black Seat Doral' }, { id: 'u', lat: 25.8103, lng: -80.3406, label: 'Tu ubicación', tone: 'user' }], route },
};
