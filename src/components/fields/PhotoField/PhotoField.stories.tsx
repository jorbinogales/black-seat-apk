import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { componentDocs } from '../../../storybook/docSpec';
import { Showcase, Specimen } from '../../../storybook/Showcase';
import { PhotoField } from './PhotoField';

function Demo({ initial = '', error }: { initial?: string; error?: string }) {
  const [photo, setPhoto] = useState(initial);
  return <PhotoField label="Foto del vehículo" hint="Que se vea completo." value={photo} onChange={setPhoto} error={error} />;
}

const meta = {
  title: 'Componentes/Campos/Foto',
  component: PhotoField,
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose: 'Pide una foto con la cámara del teléfono (el vehículo de la reserva), la comprime y muestra la miniatura con «Tomar otra».',
          anatomy: ['**Etiqueta** y pista', '**Zona de captura** (sin foto) o **miniatura 4:3** con «Tomar otra»', '**Error** con icono'],
          props: ['`value` es un data URL JPEG (o `""`); `onChange` recibe la foto ya comprimida (lado mayor ≤ 1280 px, calidad 0.7).', 'Usa `<input type="file" accept="image/*" capture="environment">`: abre la cámara en el teléfono y el selector de archivos en escritorio.'],
          states: ['Reposo · foco visible · procesando (lee y comprime) · con foto · error de lectura · error de validación'],
          tokens: [['Zona de captura', 'surface.subtle · border.strong (guion) · radius.lg'], ['Error', 'status.danger.solid · status.danger.fg']],
          responsive: ['Ocupa el ancho del contenedor; la miniatura mantiene 4:3.'],
          a11y: ['Grupo con nombre (la etiqueta); el botón de captura mide ≥ 44 px y tiene foco visible.', 'El error se anuncia con `role="alert"` y el estado «Preparando la foto…» con `aria-live`.'],
          content: [['Tomar foto · Tomar otra', 'Take photo · Take another'], ['No pudimos leer esa foto. Inténtalo de nuevo.', "We couldn't read that photo. Try again."]],
          example: '**Con foto** muestra la foto recordada de la reserva anterior, lista para cambiarla.',
        }),
      },
    },
  },
} satisfies Meta<typeof PhotoField>;
export default meta;
type Story = StoryObj<typeof meta>;

const noop = { label: '', value: '', onChange: () => undefined };
export const Interactivo: Story = {
  args: noop,
  render: () => (
    <Showcase maxWidth={360}>
      <Specimen label="Sin foto" direction="column" align="stretch">
        <Demo />
      </Specimen>
      <Specimen label="Error de validación" direction="column" align="stretch">
        <Demo error="Toma una foto del vehículo." />
      </Specimen>
      <Specimen label="Ejemplo de negocio · foto recordada" direction="column" align="stretch">
        <Demo initial="/photos/detailing-sedan.jpg" />
      </Specimen>
    </Showcase>
  ),
};
