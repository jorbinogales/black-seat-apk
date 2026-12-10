import type { L } from './ui';

/** Demo customer of the profile stories. */
export const user = {
  name: 'Andrea Salcedo',
  email: 'andrea.salcedo@example.com',
  phone: '(305) 555-0188',
};

// ---------------------------------------------------------------- privacy (sample content, needs legal review)

export interface PrivacySection {
  id: string;
  title: L;
  body: L[];
}

export const privacyUpdated: L = { es: 'Última actualización: 12 de noviembre de 2026', en: 'Last updated: November 12, 2026' };

/** SAMPLE CONTENT: plausible placeholder text that must be reviewed by legal counsel before launch. */
export const privacySections: PrivacySection[] = [
  {
    id: 'collect',
    title: { es: 'Datos que recopilamos', en: 'Data we collect' },
    body: [
      {
        es: 'Cuando creas tu cuenta y reservas un servicio recopilamos tu nombre, correo electrónico, número de teléfono y los datos de tus vehículos (marca, modelo, año y placa).',
        en: 'When you create your account and book a service we collect your name, email address, phone number and your vehicle details (make, model, year and plate).',
      },
      {
        es: 'Para recogidas en subasta también guardamos la subasta, el número de lote y el código de recogida que nos indicas.',
        en: 'For auction pickups we also store the auction, lot number and pickup code you give us.',
      },
    ],
  },
  {
    id: 'use',
    title: { es: 'Cómo usamos tu información', en: 'How we use your information' },
    body: [
      {
        es: 'Usamos tus datos para confirmar y realizar tus reservas, asignar a un operador, avisarte del estado de cada servicio, darte soporte y mejorar Black Seat.',
        en: 'We use your data to confirm and carry out your bookings, assign an operator, keep you updated on each service, give you support and improve Black Seat.',
      },
      {
        es: 'Solo te enviamos promociones si activaste esa opción, y puedes desactivarla cuando quieras desde Notificaciones.',
        en: 'We only send promotions if you turned that option on, and you can turn it off at any time from Notifications.',
      },
    ],
  },
  {
    id: 'location',
    title: { es: 'Ubicación', en: 'Location' },
    body: [
      {
        es: 'Con tu permiso usamos la ubicación del dispositivo para sugerir tu dirección y mostrarte el avance del operador en el mapa. La ubicación del operador solo es visible durante tu servicio.',
        en: 'With your permission we use your device location to suggest your address and show your operator’s progress on the map. The operator’s location is only visible during your service.',
      },
      {
        es: 'Puedes retirar el permiso en los ajustes de tu dispositivo; podrás seguir escribiendo tu dirección a mano.',
        en: 'You can withdraw permission in your device settings; you can still type your address by hand.',
      },
    ],
  },
  {
    id: 'payments',
    title: { es: 'Pagos', en: 'Payments' },
    body: [
      {
        es: 'Los pagos con tarjeta, Apple Pay y Google Pay los procesa un proveedor de pagos certificado. Black Seat no almacena el número completo de tu tarjeta ni su código de seguridad; solo conserva los últimos cuatro dígitos y la fecha de vencimiento para que reconozcas el método.',
        en: 'Card, Apple Pay and Google Pay payments are processed by a certified payment provider. Black Seat does not store your full card number or security code; we only keep the last four digits and the expiry date so you can recognize the method.',
      },
    ],
  },
  {
    id: 'sharing',
    title: { es: 'Con quién compartimos datos', en: 'Who we share data with' },
    body: [
      {
        es: 'No vendemos tus datos. Los compartimos únicamente con proveedores que nos ayudan a operar (pagos, mapas, mensajería) y con las subastas cuando es necesario para retirar tu vehículo, o cuando la ley lo exige.',
        en: 'We do not sell your data. We share it only with providers that help us operate (payments, maps, messaging) and with auctions when needed to collect your vehicle, or when the law requires it.',
      },
    ],
  },
  {
    id: 'rights',
    title: { es: 'Tus derechos', en: 'Your rights' },
    body: [
      {
        es: 'Puedes ver y corregir tus datos desde Tu perfil, y pedirnos que eliminemos tu cuenta y la información asociada. Conservamos solo lo que la ley nos obliga a guardar, como los comprobantes de pago.',
        en: 'You can view and correct your data from Your profile, and ask us to delete your account and associated information. We keep only what the law requires, such as payment receipts.',
      },
    ],
  },
  {
    id: 'contact',
    title: { es: 'Contacto', en: 'Contact' },
    body: [
      {
        es: 'Si tienes preguntas sobre esta política escríbenos a privacidad@blackseatmiami.com o llama al +1 (305) 555-0142.',
        en: 'If you have questions about this policy write to privacidad@blackseatmiami.com or call +1 (305) 555-0142.',
      },
    ],
  },
];
