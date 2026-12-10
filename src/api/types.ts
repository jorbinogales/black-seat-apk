import type { BookingStatus, PaymentStatus } from '../domain/status';

/** Wire types of the Black Seat API (verified against /docs-json and live responses). */

export interface FieldError {
  field: string;
  code: string;
  message: string;
}

/** Response envelope shared by every endpoint. */
export interface Envelope<T> {
  status: 'SUCCESS' | 'FAILED' | 'ERROR';
  statusCode: number;
  path: string;
  method: string;
  timestamp: string;
  requestId: string;
  message: string | null;
  data: T | null;
  /** Only on list endpoints. */
  paginate?: Pagination | null;
  errors: FieldError[] | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
}

export interface Paged<T> {
  items: T[];
  paginate: Pagination;
}

export interface Tokens {
  accessToken: string;
  /** Seconds. */
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  tokenType: 'Bearer';
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: 'CLIENT' | 'ADMIN';
  status: 'ACTIVE' | 'DISABLED';
  createdAt: string;
}

export interface AuthSession {
  user: User;
  tokens: Tokens;
}

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface UpdateMeInput {
  firstName?: string;
  lastName?: string;
  /** `null` clears it. */
  phone?: string | null;
}

// ── Catalog, bookings and payments (docs/BOOKINGS.md of the API) ──────────────
// Amounts on the wire are integer cents (USD). The UI divides by 100 only to display.


export type WireUnit = 'detailing' | 'towing' | 'personal-washing';
export type WireMethod = 'card' | 'apple-pay' | 'zelle' | 'cash';
export interface Localized {
  es: string;
  en: string;
}

export interface CatalogPackage {
  id: string;
  unit: WireUnit;
  name: Localized;
  durationMin: number;
  /** Cents. */
  price: number;
  currency: string;
  priceFrom: boolean;
}
export interface CatalogCenter {
  id: string;
  name: string;
  units: WireUnit[];
}
export interface CatalogYard {
  id: string;
  auction: 'copart' | 'iaa';
  name: string;
}

export interface WireAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
  reference?: string;
  // TODO(api): the real API has no coordinates on addresses yet. Optional here; the app sends them when it knows them
  // (current location or the pin the customer placed) so the crew can navigate without re-geocoding.
  lat?: number;
  lng?: number;
}

/** Body of POST /v1/bookings. The server computes the price: never send an amount. */
export interface CreateBookingInput {
  packageId: string;
  /** ISO-8601 with `Z` or an offset; future and less than a year away. */
  scheduledAt: string;
  centerId?: string;
  address?: WireAddress;
  auction?: { yardId: string; lot: string; code: string };
  /**
   * Photo of the vehicle as a JPEG data URL (≤ 1280 px, ~200 KB). Replaces the old `vehicle` object.
   * TODO(api): the real API still expects `vehicle { kind, year, make, model }`. It needs a photo-upload endpoint
   * (multipart or a signed URL) and a `vehiclePhotoUrl` on the booking; until then this data URL only works with the demo API.
   */
  vehiclePhoto: string;
  notes?: string;
  paymentMethod: WireMethod;
}

export interface ApiBooking {
  /** UUID, for URLs. */
  id: string;
  /** What the customer sees: "BS-10001". */
  reference: string;
  unit: WireUnit;
  packageId: string;
  status: BookingStatus;
  assignment: { status: 'unassigned' | 'assigned'; professionalId: string | null };
  /** The latest attempt; `pending` with `method: null` before any. */
  payment: { status: PaymentStatus; method: WireMethod | null; paymentId: string | null; reference: string | null };
  /** UTC instant. */
  scheduledAt: string;
  durationMin: number;
  centerId: string | null;
  address: WireAddress | null;
  auction: { auction: 'copart' | 'iaa'; yardId: string; lot: string; code: string } | null;
  /** Data URL (demo) or URL of the customer's vehicle photo. TODO(api): see `CreateBookingInput.vehiclePhoto`. */
  vehiclePhoto: string | null;
  notes: string | null;
  lines: { code: string; kind: 'charge' | 'discount' | 'free'; label: Localized; amount: number }[];
  /** Cents. */
  total: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentAttempt {
  paymentId: string;
  method: WireMethod;
  status: PaymentStatus;
  /** Cents. */
  amount: number;
  currency: string;
  /** Stripe PaymentIntent client secret (online methods). A secret: never log it. */
  clientSecret: string | null;
  publishableKey: string | null;
}
