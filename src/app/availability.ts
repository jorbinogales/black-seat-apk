import dayjs, { type Dayjs } from 'dayjs';
import type { DayState } from '../components/date-time/Calendar/Calendar';
import type { SlotOption } from '../components/date-time/TimeSlotGroup/TimeSlotGroup';
import type { BusinessUnit } from '../domain/units';
import { BOOKING_TZ } from './bookingModel';

/*
 * ponytail: there is no availability endpoint yet, so the offer is the business hours below (Sundays closed,
 * Towing on Saturday mornings only) with a 2-hour lead time and no capacity. The API rejects past times; a
 * taken slot would surface as an API error. Swap for GET availability when it exists.
 */
const hoursByUnit: Record<BusinessUnit, string[]> = {
  detailing: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
  towing: ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'],
  'personal-washing': ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'],
};
const LEAD_MINUTES = 120;

/** Today in Miami as a plain calendar day (no time zone attached, like the days of the strip). */
export const miamiToday = () => dayjs(dayjs().tz(BOOKING_TZ).format('YYYY-MM-DD'));

/** Bookable slots of a day: business hours, minus anything sooner than the lead time. */
export function getSlots(day: Dayjs, unit: BusinessUnit, now = dayjs()): SlotOption[] {
  if (day.day() === 0) return [];
  const iso = day.format('YYYY-MM-DD');
  const earliest = now.add(LEAD_MINUTES, 'minute');
  return hoursByUnit[unit]
    .filter((h) => !(unit === 'towing' && day.day() === 6 && Number(h.slice(0, 2)) >= 12))
    .filter((h) => dayjs.tz(`${iso} ${h}`, BOOKING_TZ).isAfter(earliest))
    .map((value) => ({ value, status: 'available' as const }));
}

export const getDayState = (day: Dayjs, unit: BusinessUnit): DayState => (getSlots(day, unit).length ? 'available' : 'closed');

/**
 * "Ahora mismo": open now if today is a working day and the current Miami time is within the unit's hours
 * (from its first slot to one hour after its last). Returns the date and the time (next 5 minutes) to book, or null.
 */
export function openNow(unit: BusinessUnit, now: Date = new Date()): { date: string; time: string } | null {
  const local = dayjs(now).tz(BOOKING_TZ);
  const day = local.day();
  if (day === 0) return null;
  const hours = hoursByUnit[unit].filter((h) => !(unit === 'towing' && day === 6 && Number(h.slice(0, 2)) >= 12));
  if (!hours.length) return null;
  const minutes = local.hour() * 60 + local.minute();
  const toMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
  if (minutes < toMin(hours[0]) || minutes >= toMin(hours[hours.length - 1]) + 60) return null;
  const at = local.add(5 - (local.minute() % 5), 'minute');
  return { date: at.format('YYYY-MM-DD'), time: at.format('HH:mm') };
}

/** The first bookable day and time from `from` on (two weeks ahead at most). */
export function firstOpening(unit: BusinessUnit, from = miamiToday()): { day: Dayjs; time: string } | null {
  for (let i = 0; i < 14; i++) {
    const day = from.add(i, 'day');
    const slot = getSlots(day, unit)[0];
    if (slot) return { day, time: slot.value };
  }
  return null;
}
