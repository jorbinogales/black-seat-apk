import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { componentDocs } from '../../../storybook/docSpec';
import { AddressPicker, type AddressPickerProps, type AddressValue } from './AddressPicker';
import { StaticAddressPicker } from './StaticAddressPicker';

const here: AddressValue = { line1: '7845 NW 36th St', city: 'Doral', zip: '33166', lat: 25.8103, lng: -80.3406 };

function Demo(props: Partial<Omit<AddressPickerProps, 'value' | 'onChange'>> & { initial?: AddressValue }) {
  const { initial = here, ...over } = props;
  const [value, setValue] = useState(initial);
  return (
    <div style={{ maxWidth: 390, padding: 20 }}>
      <StaticAddressPicker value={value} onChange={(p) => setValue((v) => ({ ...v, ...p }))} {...over} />
    </div>
  );
}

const meta = {
  title: 'Componentes/Direcciones/Selector de dirección',
  component: AddressPicker,
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose: 'Elige dónde es el servicio (Personal Washing, Towing): la ubicación actual por defecto, un mapa para mover el pin, búsqueda de otra dirección y los campos calle, ciudad y ZIP como respaldo siempre disponible.',
          anatomy: ['**Aviso de permiso** (denegado / sin ubicación)', '**Búsqueda** con resultados', '**Mapa** con pin al centro (opcional)', '**Usar mi ubicación**', '**Dirección elegida** en texto legible', '**Campos** calle, ciudad, ZIP', '**Atribución** © OpenStreetMap contributors'],
          props: ['Es presentacional: `ConnectedAddressPicker` (app) conecta el permiso de ubicación, MapLibre con teselas de OpenFreeMap y Photon (búsqueda y dirección del pin). En Storybook se usa `StaticAddressPicker` con un mapa dibujado.', '`map` ausente o `mapUnavailable`: sin mapa, el formulario sigue funcionando.'],
          states: ['Buscando ubicación · listo · permiso denegado · ubicación no disponible · buscando dirección del pin · sin mapa · error de campo'],
          tokens: [['Resultados', 'surface.raised · border.subtle · radius.lg'], ['Dirección elegida', 'Card filled → surface.subtle'], ['Avisos', 'InlineAlert warning / info']],
          responsive: ['A 320 px los campos ciudad y ZIP conservan 112 px para el ZIP; las direcciones largas se parten.'],
          a11y: ['Cada campo tiene etiqueta visible; el botón y los resultados miden ≥ 44 px.', 'Resultados en una lista con nombre y recuento anunciado; la dirección elegida se anuncia (`aria-live`).', 'El pin no es el único medio: la dirección también está en texto y en los campos.'],
          content: [['Usar mi ubicación', 'Use my location'], ['Sin permiso de ubicación', 'Location permission is off'], ['El mapa no está disponible ahora. Escribe tu dirección en los campos.', 'The map is not available right now. Type your address in the fields.']],
          example: '**Con mapa** muestra una dirección de Doral; **Permiso denegado** y **Sin mapa** son los respaldos.',
        }),
      },
    },
  },
} satisfies Meta<typeof AddressPicker>;
export default meta;
type Story = StoryObj<typeof meta>;

const base = { value: here, onChange: () => undefined, status: 'ready' as const, onUseMyLocation: () => undefined };
export const ConMapa: Story = { name: 'Con mapa (mapa simulado)', args: base, render: () => <Demo /> };
export const Buscando: Story = { name: 'Buscando ubicación', args: base, render: () => <Demo status="locating" initial={{ line1: '', city: '', zip: '' }} /> };
export const PermisoDenegado: Story = { name: 'Permiso denegado', args: base, render: () => <Demo status="denied" initial={{ line1: '', city: '', zip: '' }} /> };
export const Sinubicacion: Story = { name: 'Ubicación no disponible', args: base, render: () => <Demo status="unavailable" initial={{ line1: '', city: '', zip: '' }} /> };
export const SinMapa: Story = {
  name: 'Sin mapa (sin red): solo formulario',
  args: base,
  render: () => (
    <div style={{ maxWidth: 390, padding: 20 }}>
      <AddressPicker {...base} mapUnavailable status="unavailable" search={{ query: '', onQuery: () => undefined, results: [], failed: true, onPick: () => undefined }} />
    </div>
  ),
};
export const ConErrores: Story = {
  name: 'Campos con error',
  args: base,
  render: () => <Demo initial={{ line1: '', city: '', zip: '331' }} errors={{ line1: 'Completa este campo.', city: 'Completa este campo.', zip: 'Escribe 5 dígitos, por ejemplo 33166.' }} />,
};
