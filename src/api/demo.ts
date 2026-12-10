import { auctionYards, centers, servicePackages } from '../mocks/catalog';
import type { ApiBooking, CatalogPackage, CreateBookingInput, Envelope, User, WireMethod } from './types';

/**
 * Demo mode (VITE_DEMO=1): a fake Black Seat API inside the browser, so the front runs with no backend.
 * State lives in localStorage; any email/password signs in. Card payments are marked paid without Stripe.
 * ponytail: one shared store, no validation beyond what the screens need; the real API stays the contract.
 */
export const DEMO = import.meta.env.VITE_DEMO === '1';

interface Store {
  users: (User & { password: string })[];
  currentUserId: string | null;
  bookings: ApiBooking[];
  seq: number;
}

const KEY = 'bs-demo-api';
const load = (): Store => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (s?.users) return s as Store;
  } catch {
    /* first run */
  }
  return { users: [], currentUserId: null, bookings: [], seq: 10001 };
};
const save = (s: Store) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Photos are big and localStorage is small: keep only the newest booking's photo and try again.
    s.bookings.slice(0, -1).forEach((b) => (b.vehiclePhoto = null));
    localStorage.setItem(KEY, JSON.stringify(s));
  }
};

class DemoError extends Error {
  readonly statusCode: number;
  readonly errors: { field: string; code: string; message: string }[];
  constructor(statusCode: number, message: string, errors: DemoError['errors'] = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const tokens = (userId: string) => ({
  accessToken: `demo-access-${userId}`,
  accessTokenExpiresIn: 3600,
  refreshToken: `demo-refresh-${userId}`,
  refreshTokenExpiresAt: new Date(Date.now() + 30 * 864e5).toISOString(),
  tokenType: 'Bearer' as const,
});
const publicUser = ({ password: _pw, ...u }: Store['users'][number]): User => u;

const packages: CatalogPackage[] = servicePackages.map((p) => ({
  id: p.id,
  unit: p.unit,
  name: p.name,
  durationMin: p.durationMin,
  price: Math.round(p.price * 100),
  currency: 'USD',
  priceFrom: p.unit === 'towing',
}));

type Body = Record<string, unknown>;

function route(s: Store, method: string, path: string, body: Body, token: string | null): unknown {
  const [pathname, query = ''] = path.split('?');
  const unit = new URLSearchParams(query).get('unit');
  const me = () => {
    const u = s.users.find((x) => token === `demo-access-${x.id}`);
    if (!u) throw new DemoError(401, 'Unauthorized');
    return u;
  };

  if (method === 'POST' && pathname === '/auth/register') {
    const email = String(body.email ?? '').toLowerCase();
    if (s.users.some((u) => u.email === email)) throw new DemoError(409, 'Email already registered', [{ field: 'email', code: 'taken', message: 'Email already registered' }]);
    const u = { id: `u-${Date.now()}`, email, password: String(body.password ?? ''), firstName: String(body.firstName ?? ''), lastName: String(body.lastName ?? ''), phone: (body.phone as string) ?? null, role: 'CLIENT' as const, status: 'ACTIVE' as const, createdAt: new Date().toISOString() };
    s.users.push(u);
    s.currentUserId = u.id;
    return { user: publicUser(u), tokens: tokens(u.id) };
  }
  if (method === 'POST' && pathname === '/auth/login') {
    const email = String(body.email ?? '').toLowerCase();
    // Demo: any credentials work; an unknown email gets an account on the fly.
    let u = s.users.find((x) => x.email === email);
    if (!u) {
      u = { id: `u-${Date.now()}`, email, password: String(body.password ?? ''), firstName: email.split('@')[0] || 'Cliente', lastName: '', phone: null, role: 'CLIENT', status: 'ACTIVE', createdAt: new Date().toISOString() };
      s.users.push(u);
    }
    s.currentUserId = u.id;
    return { user: publicUser(u), tokens: tokens(u.id) };
  }
  if (method === 'POST' && pathname === '/auth/google') {
    // Simulated Google account: always the same test user, created on first use.
    const email = 'cliente.demo@gmail.com';
    let u = s.users.find((x) => x.email === email);
    if (!u) {
      u = { id: 'u-google-demo', email, password: '', firstName: 'Cliente', lastName: 'Google', phone: null, role: 'CLIENT', status: 'ACTIVE', createdAt: new Date().toISOString() };
      s.users.push(u);
    }
    s.currentUserId = u.id;
    return { user: publicUser(u), tokens: tokens(u.id) };
  }
  if (method === 'POST' && pathname === '/auth/refresh') {
    const u = s.users.find((x) => body.refreshToken === `demo-refresh-${x.id}`);
    if (!u) throw new DemoError(401, 'Invalid refresh token');
    return tokens(u.id);
  }
  if (method === 'POST' && pathname === '/auth/logout') {
    s.currentUserId = null;
    return null;
  }
  if (pathname === '/users/me') {
    const u = me();
    if (method === 'PATCH') Object.assign(u, body);
    return publicUser(u);
  }

  if (pathname === '/catalog/packages') return packages.filter((p) => !unit || p.unit === unit);
  if (pathname === '/catalog/centers') return centers.filter((c) => !unit || c.units.includes(unit as never)).map((c) => ({ id: c.id, name: c.name, units: c.units }));
  if (pathname === '/catalog/auction-yards') return auctionYards.map((y) => ({ id: y.id, auction: y.auction, name: y.name }));

  if (pathname === '/bookings' && method === 'GET') {
    const u = me();
    return s.bookings.filter((b) => b.id.startsWith(`${u.id}:`)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  if (pathname === '/bookings' && method === 'POST') {
    const u = me();
    const input = body as unknown as CreateBookingInput;
    const pkg = packages.find((p) => p.id === input.packageId);
    if (!pkg) throw new DemoError(400, 'Unknown package', [{ field: 'packageId', code: 'unknown_package', message: 'Unknown package' }]);
    const yard = input.auction ? auctionYards.find((y) => y.id === input.auction!.yardId) : undefined;
    const now = new Date().toISOString();
    const b: ApiBooking = {
      id: `${u.id}:${s.seq}`,
      reference: `BS-${s.seq++}`,
      unit: pkg.unit,
      packageId: pkg.id,
      status: 'confirmed',
      assignment: { status: 'unassigned', professionalId: null },
      payment: { status: 'pending', method: input.paymentMethod, paymentId: null, reference: null },
      scheduledAt: input.scheduledAt,
      durationMin: pkg.durationMin,
      centerId: input.centerId ?? null,
      address: input.address ?? null,
      auction: input.auction && yard ? { ...input.auction, auction: yard.auction } : null,
      vehiclePhoto: input.vehiclePhoto ?? null,
      notes: input.notes ?? null,
      lines: [{ code: 'package', kind: 'charge', label: pkg.name, amount: pkg.price }],
      total: pkg.price,
      currency: 'USD',
      createdAt: now,
      updatedAt: now,
    };
    s.bookings.push(b);
    return b;
  }
  const one = pathname.match(/^\/bookings\/([^/]+)(\/payments)?$/);
  if (one) {
    me();
    const b = s.bookings.find((x) => x.id === decodeURIComponent(one[1]));
    if (!b) throw new DemoError(404, 'Booking not found');
    if (!one[2]) return b;
    const method = (body.method as WireMethod) ?? 'card';
    b.payment = { status: method === 'card' || method === 'apple-pay' ? 'paid' : 'pending', method, paymentId: `pay-${b.reference}`, reference: `DEMO-${b.reference}` };
    b.updatedAt = new Date().toISOString();
    return { paymentId: b.payment.paymentId, method, status: b.payment.status, amount: b.total, currency: 'USD', clientSecret: null, publishableKey: null };
  }
  throw new DemoError(404, `Demo API: no handler for ${method} ${pathname}`);
}

/** Same contract as a fetch to the real API: resolves the success envelope or throws `{statusCode, message, errors}`. */
export async function demoSend<T>(path: string, method: string, body: unknown, token: string | null): Promise<Envelope<T>> {
  await new Promise((r) => setTimeout(r, 250)); // feel of a network round-trip
  const s = load();
  try {
    const data = route(s, method, path, (body ?? {}) as Body, token) as T;
    save(s);
    const list = Array.isArray(data);
    return { status: 'SUCCESS', statusCode: 200, path, method, timestamp: new Date().toISOString(), requestId: 'demo', message: null, data, errors: null, paginate: list ? { page: 1, limit: (data as unknown[]).length, total: (data as unknown[]).length, totalPages: 1, hasNext: false } : null };
  } catch (e) {
    if (e instanceof DemoError) throw e;
    throw new DemoError(500, 'Demo API error');
  }
}

export { DemoError };
