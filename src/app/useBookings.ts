import { useCallback, useEffect, useState } from 'react';
import { getBooking, listBookings } from '../api/bookings';
import type { ApiBooking } from '../api/types';

export type LoadStatus = 'loading' | 'error' | 'ready';

/** Ids that come from the API are UUIDs; the prototype's mock bookings use "BS-24117" style ids. */
export const isServerId = (id?: string): id is string => Boolean(id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id));

/** One booking. `refresh` re-reads it silently (no loading flash): used to wait for the Stripe webhook. */
export function useBooking(id: string | undefined) {
  const [state, setState] = useState<{ status: LoadStatus; booking: ApiBooking | null }>({ status: 'loading', booking: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setState({ status: 'loading', booking: null });
    getBooking(id).then(
      (booking) => alive && setState({ status: 'ready', booking }),
      () => alive && setState({ status: 'error', booking: null }),
    );
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  const refresh = useCallback(async () => {
    if (!id) return;
    const booking = await getBooking(id);
    setState({ status: 'ready', booking });
  }, [id]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, refresh, reload };
}

const PAGE = 100;
const MAX_PAGES = 5;

/** All of my bookings, newest first (pages of 100 up to 500, far beyond what a customer has). */
export function useMyBookings() {
  const [state, setState] = useState<{ status: LoadStatus; bookings: ApiBooking[] }>({ status: 'loading', bookings: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading', bookings: [] });
    (async () => {
      const all: ApiBooking[] = [];
      for (let page = 1; page <= MAX_PAGES; page++) {
        const res = await listBookings(page, PAGE);
        all.push(...res.items);
        if (!res.paginate.hasNext) break;
      }
      return all;
    })().then(
      (bookings) => alive && setState({ status: 'ready', bookings }),
      () => alive && setState({ status: 'error', bookings: [] }),
    );
    return () => {
      alive = false;
    };
  }, [attempt]);

  return { ...state, reload: useCallback(() => setAttempt((n) => n + 1), []) };
}
