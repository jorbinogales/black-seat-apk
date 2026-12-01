import { BookingsList, type BookingsListProps } from '../BookingsList';

export type CancelledBookingsScreenProps = Pick<BookingsListProps, 'state' | 'bookings' | 'onRetry'>;

/** Mis reservas · Canceladas: Tabs Activas / Completadas / Canceladas opened on the "Canceladas" tab. */
export function CancelledBookingsScreen(props: CancelledBookingsScreenProps) {
  return <BookingsList initialTab="cancelled" {...props} />;
}
