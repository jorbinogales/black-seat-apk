import type { ReactNode } from 'react';
import { SplashScreen } from '../screens/access/SplashScreen/SplashScreen';
import { WelcomeScreen } from '../screens/access/WelcomeScreen/WelcomeScreen';
import { ChoosePackageScreen } from '../screens/booking/ChoosePackageScreen/ChoosePackageScreen';
import { ScheduleScreen } from '../screens/booking/ScheduleScreen/ScheduleScreen';
import { PrivacyPolicyScreen } from '../screens/profile/PrivacyPolicyScreen/PrivacyPolicyScreen';
import { BookingConfirmedRoute, BookingDetailRoute, BookingsRoute, ConfirmBookingRoute, HomeRoute } from './bookingRoutes';
import { ProfileRoute, SignInRoute, SignUpRoute, YourProfileRoute } from './connected';
import type { Route } from './nav';
import { PaymentRoute } from './PaymentRoute';

/**
 * Route name → screen. Tabs: home, bookings, profile. Booking flow: choose-package → schedule → confirm-booking →
 * (card) booking-payment → booking-confirmed. Each entry receives the route params (`p`).
 */
export const routes: Record<string, (p: NonNullable<Route['params']>) => ReactNode> = {
  splash: () => <SplashScreen />,
  welcome: () => <WelcomeScreen />,
  'sign-in': () => <SignInRoute />,
  'sign-up': () => <SignUpRoute />,
  home: () => <HomeRoute />,
  'choose-package': () => <ChoosePackageScreen />,
  schedule: () => <ScheduleScreen />,
  'confirm-booking': () => <ConfirmBookingRoute />,
  'booking-payment': (p) => <PaymentRoute bookingId={p.bookingId} />,
  'booking-confirmed': (p) => <BookingConfirmedRoute bookingId={p.bookingId} />,
  bookings: () => <BookingsRoute />,
  'booking-detail': (p) => <BookingDetailRoute bookingId={p.bookingId} />,
  profile: () => <ProfileRoute />,
  'your-profile': () => <YourProfileRoute />,
  'privacy-policy': () => <PrivacyPolicyScreen />,
};
