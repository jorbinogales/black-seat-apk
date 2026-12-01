import { request, requestPaged } from './client';
import type { ApiBooking, CreateBookingInput, Paged, PaymentAttempt, WireMethod } from './types';

export const createBooking = (input: CreateBookingInput) => request<ApiBooking>('/bookings', { method: 'POST', body: input, auth: true });
export const getBooking = (id: string) => request<ApiBooking>(`/bookings/${id}`, { auth: true });
export const listBookings = (page = 1, limit = 50): Promise<Paged<ApiBooking>> => requestPaged<ApiBooking>(`/bookings?page=${page}&limit=${limit}`, { auth: true });
/** Opens (or reuses) the payment attempt for a method; online methods return the Stripe client secret. */
export const createPayment = (bookingId: string, method: WireMethod) => request<PaymentAttempt>(`/bookings/${bookingId}/payments`, { method: 'POST', body: { method }, auth: true });
