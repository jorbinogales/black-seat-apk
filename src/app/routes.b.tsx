import { AddAddressScreen } from '../screens/profile/AddAddressScreen/AddAddressScreen';
import { AddCardScreen } from '../screens/booking/AddCardScreen/AddCardScreen';
import { AddMoneyScreen } from '../screens/profile/AddMoneyScreen/AddMoneyScreen';
import { AddVehicleScreen } from '../screens/booking/AddVehicleScreen/AddVehicleScreen';
import { AddressesScreen } from '../screens/profile/AddressesScreen/AddressesScreen';
import { AuctionPickupScreen } from '../screens/booking/AuctionPickupScreen/AuctionPickupScreen';
import { ChatsScreen } from '../screens/messages/ChatsScreen/ChatsScreen';
import { ChoosePackageScreen } from '../screens/booking/ChoosePackageScreen/ChoosePackageScreen';
import { ConversationScreen } from '../screens/messages/ConversationScreen/ConversationScreen';
import { HelpCenterScreen } from '../screens/profile/HelpCenterScreen/HelpCenterScreen';
import { InviteFriendsScreen } from '../screens/profile/InviteFriendsScreen/InviteFriendsScreen';
import { PasswordManagerScreen } from '../screens/profile/PasswordManagerScreen/PasswordManagerScreen';
import { PaymentMethodScreen } from '../screens/booking/PaymentMethodScreen/PaymentMethodScreen';
import { PaymentMethodsScreen } from '../screens/profile/PaymentMethodsScreen/PaymentMethodsScreen';
import { PickupAddressScreen } from '../screens/booking/PickupAddressScreen/PickupAddressScreen';
import { PrivacyPolicyScreen } from '../screens/profile/PrivacyPolicyScreen/PrivacyPolicyScreen';
import { ScheduleScreen } from '../screens/booking/ScheduleScreen/ScheduleScreen';
import { SelectVehicleScreen } from '../screens/booking/SelectVehicleScreen/SelectVehicleScreen';
import { TopUpSuccessScreen } from '../screens/profile/TopUpSuccessScreen/TopUpSuccessScreen';
import { TopUpWalletScreen } from '../screens/profile/TopUpWalletScreen/TopUpWalletScreen';
import { VideoCallScreen } from '../screens/messages/VideoCallScreen/VideoCallScreen';
import { VoiceCallScreen } from '../screens/messages/VoiceCallScreen/VoiceCallScreen';
import { WalletScreen } from '../screens/profile/WalletScreen/WalletScreen';
import { BookingConfirmedRoute, BookingsRoute, CancelBookingRoute, LiveLocationRoute, ReceiptRoute, ReviewSummaryRoute, TrackOrderRoute } from './bookingRoutes';
import { PaymentRoute } from './PaymentRoute';
import { ProfileRoute, YourProfileRoute } from './connected';
import type { ReactNode } from 'react';
import type { Route } from './nav';

export type RouteTable = Record<string, (p: NonNullable<Route['params']>) => ReactNode>;

/** Reserva, mis reservas, perfil y mensajes. */
export const routesB: RouteTable = {
  'add-card': () => <AddCardScreen />,
  'add-vehicle': () => <AddVehicleScreen />,
  'auction-pickup': () => <AuctionPickupScreen />,
  'booking-confirmed': (p) => <BookingConfirmedRoute bookingId={p.bookingId} />,
  'booking-payment': (p) => <PaymentRoute bookingId={p.bookingId} />,
  'choose-package': (p) => <ChoosePackageScreen unit={p.unit === 'personal-washing' ? 'personal-washing' : 'detailing'} />,
  'payment-method': () => <PaymentMethodScreen savedCards={false} />,
  'pickup-address': () => <PickupAddressScreen />,
  'receipt': (p) => <ReceiptRoute bookingId={p.bookingId} />,
  'review-summary': () => <ReviewSummaryRoute />,
  'schedule': () => <ScheduleScreen />,
  'select-vehicle': () => <SelectVehicleScreen />,
  bookings: () => <BookingsRoute tab="active" />,
  'active-bookings': () => <BookingsRoute tab="active" />,
  'cancel-booking': (p) => <CancelBookingRoute bookingId={p.bookingId} />,
  'cancelled-bookings': () => <BookingsRoute tab="cancelled" />,
  'completed-bookings': () => <BookingsRoute tab="completed" />,
  'live-location': (p) => <LiveLocationRoute bookingId={p.bookingId} />,
  'track-order': (p) => <TrackOrderRoute bookingId={p.bookingId} />,
  chat: () => <ChatsScreen />,
  'conversation': (p) => <ConversationScreen conversationId={p.conversationId} />,
  'video-call': (p) => <VideoCallScreen conversationId={p.conversationId} />,
  'voice-call': (p) => <VoiceCallScreen conversationId={p.conversationId} />,
  'add-address': () => <AddAddressScreen />,
  'add-money': () => <AddMoneyScreen />,
  'addresses': () => <AddressesScreen />,
  'help-center': () => <HelpCenterScreen />,
  'invite-friends': () => <InviteFriendsScreen />,
  'password-manager': () => <PasswordManagerScreen />,
  'payment-methods': () => <PaymentMethodsScreen />,
  'privacy-policy': () => <PrivacyPolicyScreen />,
  profile: () => <ProfileRoute />,
  'top-up-success': () => <TopUpSuccessScreen />,
  'top-up-wallet': () => <TopUpWalletScreen />,
  'wallet': () => <WalletScreen />,
  'your-profile': () => <YourProfileRoute />,
};
