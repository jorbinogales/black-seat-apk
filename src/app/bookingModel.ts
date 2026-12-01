import dayjs from 'dayjs';
import timezone from 'dayjs/plugin/timezone';
import utc from 'dayjs/plugin/utc';
import type { ApiBooking, CreateBookingInput, User, WireMethod } from '../api/types';
import type { BookingDetail, PriceLine, ServicePackage, StatusActor, StatusChange, Vehicle } from '../domain/booking';
import { getCenter, getPackage as mockPackage, getPaymentMethod, getYard } from '../mocks/catalog';
import { getAddress, getVehicle } from '../mocks/people';
import { vehicleColors, type FlowParams } from '../screens/booking/data';
import type { Catalog } from './catalog';

dayjs.extend(utc);
dayjs.extend(timezone);

/** Black Seat operates in Miami: slots are wall-clock times there and the API sends UTC instants. */
export const BOOKING_TZ = 'America/New_York';

/** "2026-12-02" + "14:00" (Miami) → ISO instant the API accepts. */
export const toScheduledAt = (date: string, time: string) => dayjs.tz(`${date} ${time}`, BOOKING_TZ).toISOString();

export const wireMethod = (methodId: string | undefined): WireMethod => {
  const m = (methodId ?? 'pm-card').replace(/^pm-/, '');
  return m === 'zelle' || m === 'cash' || m === 'apple-pay' ? m : 'card';
};

/** True for methods paid online through Stripe. */
export const isOnline = (m: WireMethod) => m === 'card' || m === 'apple-pay';

/**
 * What the steps chose (route params) → POST /v1/bookings body. The server derives the price, so no amount is
 * sent. Returns null while something required is missing. Location is per unit: detailing → center;
 * personal-washing → address; towing → address + auction.
 */
export function toCreateBody(p: FlowParams): CreateBookingInput | null {
  const unit = p.unit === 'towing' || p.unit === 'personal-washing' ? p.unit : 'detailing';
  if (!p.packageId || !p.vehicleId || !p.date || !p.time) return null;
  const v = getVehicle(p.vehicleId);
  if (!v) return null;
  const body: CreateBookingInput = {
    packageId: p.packageId,
    scheduledAt: toScheduledAt(p.date, p.time),
    vehicle: { year: v.year, make: v.make, model: v.model, color: v.color.en.toLowerCase(), kind: v.kind, plate: v.plate },
    paymentMethod: wireMethod(p.methodId),
  };
  if (p.notes?.trim()) body.notes = p.notes.trim();
  if (unit === 'detailing') {
    if (!p.centerId) return null;
    body.centerId = p.centerId;
  } else {
    const a = p.addressId ? getAddress(p.addressId) : undefined;
    if (!a) return null;
    body.address = { line1: a.line1, line2: a.line2, city: a.city, state: a.state, zip: a.zip, reference: a.reference };
    if (unit === 'towing') {
      if (!p.yardId || !p.lot || !p.code) return null;
      body.auction = { yardId: p.yardId, lot: p.lot, code: p.code };
    }
  }
  return body;
}

const SYSTEM: StatusActor = { name: 'Black Seat', role: 'system' };
const cents = (n: number) => n / 100;

/** The API booking in the shape the presentational screens already render (amounts in dollars, mock copy merged by id). */
export function bookingToDetail(b: ApiBooking, user: User | null, catalog: Pick<Catalog, 'getPackage'>): BookingDetail {
  const local = dayjs(b.scheduledAt).tz(BOOKING_TZ);
  const at = dayjs(b.updatedAt).tz(BOOKING_TZ).format('YYYY-MM-DDTHH:mm');
  const lines: PriceLine[] = b.lines.map((l) => ({ label: l.label, amount: cents(l.amount), kind: l.kind }));
  const total = cents(b.total);
  const pkg: ServicePackage =
    catalog.getPackage(b.packageId) ??
    ({ ...(mockPackage(b.packageId) ?? { tagline: { es: '', en: '' }, includes: { es: [], en: [] }, categories: [] }), id: b.packageId, unit: b.unit, name: { es: b.packageId, en: b.packageId }, durationMin: b.durationMin, price: total } as ServicePackage);
  const colorValue = b.vehicle.color ?? '';
  const colorLabel = vehicleColors.find((c) => c.value === colorValue)?.label ?? { es: colorValue, en: colorValue };
  const vehicle: Vehicle = { id: `veh-${b.id}`, customerId: user?.id ?? '', year: b.vehicle.year, make: b.vehicle.make, model: b.vehicle.model, color: colorLabel, plate: b.vehicle.plate ?? '', kind: b.vehicle.kind };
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
    center: b.centerId ? getCenter(b.centerId) : undefined,
    paymentMethod: method,
    yard: b.auction ? getYard(b.auction.yardId) : undefined,
  };
}
