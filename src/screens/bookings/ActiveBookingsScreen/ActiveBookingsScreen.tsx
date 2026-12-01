import { BookingsList, type BookingsListProps } from '../BookingsList';

export type ActiveBookingsScreenProps = Pick<BookingsListProps, 'state' | 'bookings' | 'onRetry'>;

/** Mis reservas · Activas: Tabs Activas / Completadas / Canceladas opened on the "Activas" tab. */
export function ActiveBookingsScreen(props: ActiveBookingsScreenProps) {
  return <BookingsList initialTab="active" {...props} />;
}
