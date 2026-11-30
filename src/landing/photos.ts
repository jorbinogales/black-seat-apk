import type { Localized } from '../domain/booking';

/**
 * Black Seat's own photos (Drive, 28 Nov 2026), resized to 480 and 768 px wide (3:4) and encoded as
 * WebP (q72) with a progressive JPEG fallback. Files live in `public/img/`.
 */
export interface SitePhoto {
  file: string;
  alt: Localized;
  caption: Localized;
  /** CSS object-position for crops. */
  focus?: string;
}

const L = (es: string, en: string): Localized => ({ es, en });

export const photos = {
  hero: {
    file: 'detailing-puliendo',
    alt: L('Integrante de Black Seat puliendo a mano el capó de una Toyota 4Runner negra en el taller', 'Black Seat crew member hand-polishing the hood of a black Toyota 4Runner in the shop'),
    caption: L('Toyota 4Runner · acabado a mano', 'Toyota 4Runner · hand finish'),
    focus: '35% 50%',
  },
  tesla: {
    file: 'detailing-tesla',
    alt: L('Tesla Model Y negro recién lavado mientras limpian sus rines', 'Freshly washed black Tesla Model Y while its wheels are cleaned'),
    caption: L('Tesla Model Y · exterior y rines', 'Tesla Model Y · exterior and wheels'),
  },
  pulidora: {
    file: 'detailing-pulidora',
    alt: L('Pulido con máquina orbital sobre el capó de una 4Runner negra', 'Machine polishing on the hood of a black 4Runner'),
    caption: L('Corrección de pintura', 'Paint correction'),
  },
  denali: {
    file: 'detailing-denali-interior',
    alt: L('Interior de cuero café de una GMC Denali con techo de estrellas', 'Brown leather interior of a GMC Denali with a starlight headliner'),
    caption: L('GMC Denali · interior', 'GMC Denali · interior'),
  },
  c10: {
    file: 'detailing-c10-motor',
    alt: L('Motor limpio de una Chevrolet C10 azul clásica', 'Clean engine bay of a classic blue Chevrolet C10'),
    caption: L('Chevrolet C10 · motor', 'Chevrolet C10 · engine bay'),
  },
  bmw: {
    file: 'detailing-bmw-interior',
    alt: L('Asientos de cuero color coñac de un BMW tras la limpieza de interior', 'Cognac leather seats of a BMW after interior detailing'),
    caption: L('BMW Serie 3 · interior', 'BMW 3 Series · interior'),
  },
  taller: {
    file: 'detailing-taller',
    alt: L('Taller de Black Seat con un Scion FR-S rojo en proceso de detailing', 'Black Seat shop with a red Scion FR-S being detailed'),
    caption: L('El taller', 'The shop'),
  },
} satisfies Record<string, SitePhoto>;

export const gallery: SitePhoto[] = [photos.tesla, photos.denali, photos.pulidora, photos.bmw, photos.c10, photos.taller];
