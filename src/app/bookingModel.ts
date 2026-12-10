import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import type { ApiBooking, CreateBookingInput, User, WireMethod } from '../api/types';
import type { BookingDetail, PriceLine, ServicePackage, StatusActor, StatusChange, Vehicle } from '../domain/booking';
import type { BusinessUnit } from '../domain/units';
import { getPackage as mockPackage, getPaymentMethod } from '../mocks/catalog';
import type { Catalog } from './catalog';

dayjs.extend(utc);
dayjs.extend(timezone);

/** Black Seat operates in Miami: slots are wall-clock times there and the API sends UTC instants. */
export const BOOKING_TZ = 'America/New_York';

/** "2026-12-02" + "14:00" (Miami) → ISO instant the API accepts. */
export const toScheduledAt = (date: string, time: string) => dayjs.tz(`${date} ${time}`, BOOKING_TZ).toISOString();

/** True for methods paid online through Stripe. */
export const isOnline = (m: WireMethod) => m === 'card' || m === 'apple-pay';

export type VehicleKind = Vehicle['kind'];
/** The two ways to pay in the MVP. "Pagar en sitio" is `cash` on the wire (paid to the professional on arrival). */
export type PayChoice = 'card' | 'cash';

export interface AddressDraft {
  line1: string;
  city: string;
  zip: string;
}

/** What the customer fills on "Confirmar" (and what the app remembers for the next booking). */
export interface ConfirmValues {
  kind: VehicleKind | null;
  /** Optional free text from "Agregar detalles": "Toyota Corolla 2019". */
  details: string;
  /** Detailing only. */
  centerId: string;
  /** Personal Washing (where) and Towing (delivery). */
  address: AddressDraft;
  /** Towing only. Lot and code are per pickup, so they are never remembered. */
  yardId: string;
  lot: string;
  code: string;
  method: PayChoice;
}

/** The whole booking the three steps build: steps 1–2 travel as route params, step 3 is `ConfirmValues`. */
export interface BookingDraft extends ConfirmValues {
  unit: BusinessUnit;
  packageId: string;
  date: string;
  time: string;
}

export const emptyConfirmValues: ConfirmValues = { kind: null, details: '', centerId: '', address: { line1: '', city: '', zip: '' }, yardId: '', lot: '', code: '', method: 'cash' };

/**
 * "Toyota Corolla 2019" → { year: 2019, make: 'Toyota', model: 'Corolla' }. Any order for the year.
 * ponytail: first word is the make ("Land Rover Defender" → make Land); good enough for the team to read, add separate fields if ops needs clean data.
 */
export function parseVehicleDetails(text: string): { year?: number; make?: string; model?: string } {
  const year = text.match(/\b(19[89]\d|20\d\d)\b/)?.[1];
  const [make, ...rest] = (year ? text.replace(year, ' ') : text).trim().split(/\s+/).filter(Boolean);
  return { year: year ? Number(year) : undefined, make, model: rest.join(' ') || undefined };
}

/** ZIP the API accepts (12345 or 12345-6789). */
export const isZip = (zip: string) => /^\d{5}(-\d{4})?$/.test(zip.trim());

/** Which required fields of "Confirmar" are still empty or invalid (client-side; the API has the last word). */
export function missingFields(d: Pick<BookingDraft, 'unit'> & ConfirmValues) {
  const where = d.unit !== 'detailing';
  return {
    kind: !d.kind,
    centerId: d.unit === 'detailing' && !d.centerId,
    line1: where && !d.address.line1.trim(),
    city: where && !d.address.city.trim(),
    zip: where && !isZip(d.address.zip),
    yardId: d.unit === 'towing' && !d.yardId,
    lot: d.unit === 'towing' && !d.lot.trim(),
    code: d.unit === 'towing' && !d.code.trim(),
  };
}

/**
 * The draft → POST /v1/bookings body. The ONLY place the body is assembled. The server derives the price, so no
 * amount is sent. Returns null while something required on the client is missing.
 * Location per unit: detailing → center; personal-washing → address; towing → address + auction.
 */
export function toCreateBody(d: BookingDraft): CreateBookingInput | null {
  if (!d.packageId || !d.date || !d.time || Object.values(missingFields(d)).some(Boolean) || !d.kind) return null;
  const { year, make, model } = parseVehicleDetails(d.details);
  const body: CreateBookingInput = {
    packageId: d.packageId,
    scheduledAt: toScheduledAt(d.date, d.time),
    // TODO(api): the API still requires vehicle.year (1980–2100), vehicle.make and vehicle.model (non-empty).
    // The MVP only asks for the vehicle kind; year/make/model go only when the customer typed them in "Agregar
    // detalles". Nothing is invented here: without them POST /v1/bookings answers 400 on `vehicle.*` and
    // ConfirmBookingRoute asks for the details. Once the API makes them optional, nothing else has to change.
    vehicle: { kind: d.kind, ...(year && { year }), ...(make && { make }), ...(model && { model }) },
    paymentMethod: d.method,
  };
  if (d.unit === 'detailing') body.centerId = d.centerId;
  else {
    // ponytail: state fixed to FL (the service area is South Florida); add a field if the area grows.
    body.address = { line1: d.address.line1.trim(), city: d.address.city.trim(), state: 'FL', zip: d.address.zip.trim() };
    if (d.unit === 'towing') body.auction = { yardId: d.yardId, lot: d.lot.trim(), code: d.code.trim() };
  }
  return body;
}

// ── Remembered between bookings (this device only) ───────────────────────────
const MEMORY_KEY = 'bs-last-booking';
type Remembered = Omit<ConfirmValues, 'lot' | 'code'>;

/** What the last booking used, to prefill "Confirmar". Lot and pickup code are never stored (per pickup, and the code is a gate pass). */
export function recallConfirmValues(): ConfirmValues {
  try {
    const saved = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? '{}') as Partial<Remembered>;
    return { ...emptyConfirmValues, ...saved, address: { ...emptyConfirmValues.address, ...saved.address }, lot: '', code: '' };
  } catch {
    return emptyConfirmValues;
  }
}

export function rememberConfirmValues(v: ConfirmValues) {
  const { lot: _lot, code: _code, ...keep } = v;
  try {
    localStorage.setItem(MEMORY_KEY, JSON.stringify(keep satisfies Remembered));
  } catch {
    /* private mode: just not remembered */
  }
}

/** Signing out forgets the address and vehicle (another person may sign in on this phone). */
export function forgetConfirmValues() {
  try {
    localStorage.removeItem(MEMORY_KEY);
  } catch {
    /* nothing stored */
  }
}

// ── API booking → what the screens render ────────────────────────────────────
const SYSTEM: StatusActor = { name: 'Black Seat', role: 'system' };
const cents = (n: number) => n / 100;

/** Upcoming = not finished yet. */
export const isUpcoming = (b: Pick<BookingDetail, 'status'>) => b.status !== 'completed' && b.status !== 'cancelled';
/** A card booking whose payment did not go through yet: "Pagar" is offered. */
export const isPayable = (b: Pick<BookingDetail, 'status' | 'payment'>) => b.status === 'pending_confirmation' && b.payment.status !== 'paid' && b.payment.methodId === 'pm-card';

/** The API booking in the shape the presentational screens render (amounts in dollars, front copy merged by id). */
export function bookingToDetail(b: ApiBooking, user: User | null, catalog: Pick<Catalog, 'getPackage' | 'centers' | 'yards'>): BookingDetail {
  const local = dayjs(b.scheduledAt).tz(BOOKING_TZ);
  const at = dayjs(b.updatedAt).tz(BOOKING_TZ).format('YYYY-MM-DDTHH:mm');
  const lines: PriceLine[] = b.lines.map((l) => ({ label: l.label, amount: cents(l.amount), kind: l.kind }));
  const total = cents(b.total);
  const pkg: ServicePackage =
    catalog.getPackage(b.packageId) ??
    ({ ...(mockPackage(b.packageId) ?? { tagline: { es: '', en: '' }, includes: { es: [], en: [] }, categories: [] }), id: b.packageId, unit: b.unit, name: { es: b.packageId, en: b.packageId }, durationMin: b.durationMin, price: total } as ServicePackage);
  const color = b.vehicle.color ?? '';
  const vehicle: Vehicle = { id: `veh-${b.id}`, customerId: user?.id ?? '', year: b.vehicle.year, make: b.vehicle.make, model: b.vehicle.model, color: { es: color, en: color }, plate: b.vehicle.plate ?? '', kind: b.vehicle.kind };
  const method = getPaymentMethod(`pm-${b.payment.method ?? 'card'}`);
  const history: StatusChange[] = [
    { id: `${b.id}-booking`, dimension: 'booking', status: b.status, at, by: SYSTEM },
    { id: `${b.id}-payment`, dimension: 'payment', status: b.payment.status, at, by: SYSTEM },
  ];
  return {
    id: b.reference,
    serverId: b.id,
    unit: b.unit,
    packageId: b.packageId,
    customerId: user?.id ?? '',
    vehicleId: vehicle.id,
    date: local.format('YYYY-MM-DD'),
    time: local.format('HH:mm'),
    centerId: b.centerId ?? undefined,
    address: b.address ? { ...b.address, line2: b.address.line2 ?? undefined, reference: b.address.reference ?? undefined } : undefined,
    auction: b.auction ?? undefined,
    status: b.status,
    assignment: { status: b.assignment.status, professionalId: b.assignment.professionalId ?? undefined },
    payment: { status: b.payment.status, methodId: method.id, reference: b.payment.reference ?? undefined },
    lines,
    total,
    history,
    notes: b.notes ?? undefined,
    package: pkg,
    customer: { id: user?.id ?? '', name: user ? `${user.firstName} ${user.lastName}`.trim() : '', email: user?.email ?? '', phone: user?.phone ?? '' },
    vehicle,
    center: b.centerId ? catalog.centers.find((c) => c.id === b.centerId) : undefined,
    paymentMethod: method,
    yard: b.auction ? catalog.yards.find((y) => y.id === b.auction!.yardId) : undefined,
  };
}
