import { BookingsList, type BookingsListProps } from '../BookingsList';

export type CompletedBookingsScreenProps = Pick<BookingsListProps, 'state' | 'bookings' | 'onRetry'>;

/** Mis reservas · Completadas: Tabs Activas / Completadas / Canceladas opened on the "Completadas" tab. */
export function CompletedBookingsScreen(props: CompletedBookingsScreenProps) {
  return <BookingsList initialTab="completed" {...props} />;
}
