import { clearRefreshToken, getAccessToken, readRefreshToken, setAccessToken, writeRefreshToken } from './tokenStore';
import type { Envelope, FieldError, Paged, Tokens } from './types';
import { DEMO, demoSend, type DemoError } from './demo';

/** Any failed call: HTTP error, API `FAILED`/`ERROR` envelope, or no response at all (`statusCode` 0). */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly errors: FieldError[];
  readonly requestId: string | null;
  /** Seconds to wait, from `Retry-After` on a 429. */
  readonly retryAfter: number | null;

  constructor(init: { statusCode: number; message: string; errors?: FieldError[] | null; requestId?: string | null; retryAfter?: number | null }) {
    super(init.message);
    this.name = 'ApiError';
    this.statusCode = init.statusCode;
    this.errors = init.errors ?? [];
    this.requestId = init.requestId ?? null;
    this.retryAfter = init.retryAfter ?? null;
  }

  get isNetwork() {
    return this.statusCode === 0;
  }
}

const baseUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
const apiKey = import.meta.env.VITE_API_KEY ?? '';

/** Called when the session cannot be recovered (refresh rejected). The session provider clears its state. */
let onSessionLost: () => void = () => {};
export const setSessionLostHandler = (fn: () => void) => {
  onSessionLost = fn;
};

function parseRetryAfter(h: string | null): number | null {
  if (!h) return null;
  const secs = Number(h);
  if (Number.isFinite(secs)) return Math.max(0, Math.ceil(secs));
  const at = Date.parse(h);
  return Number.isNaN(at) ? null : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}

interface Options {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  /** Attach the bearer token and refresh-and-retry once on 401. */
  auth?: boolean;
}

async function send<T>(path: string, { method = 'GET', body, auth = false }: Options, token: string | null): Promise<Envelope<T>> {
  if (DEMO) {
    try {
      return await demoSend<T>(path, method, body, auth ? token : null);
    } catch (e) {
      const d = e as DemoError;
      throw new ApiError({ statusCode: d.statusCode, message: d.message, errors: d.errors });
    }
  }
  if (!baseUrl || !apiKey) throw new ApiError({ statusCode: 0, message: 'API not configured: set VITE_API_URL and VITE_API_KEY' });
  const headers: Record<string, string> = { 'x-api-key': apiKey, Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${baseUrl}/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError({ statusCode: 0, message: 'Network error' });
  }

  let env: Envelope<T> | null = null;
  try {
    env = (await res.json()) as Envelope<T>;
  } catch {
    /* non-JSON body (proxy error page) */
  }
  if (res.ok && env?.status === 'SUCCESS') return env;
  throw new ApiError({
    statusCode: res.status,
    message: env?.message ?? res.statusText ?? 'Request failed',
    errors: env?.errors,
    requestId: env?.requestId,
    retryAfter: parseRetryAfter(res.headers.get('Retry-After')),
  });
}

/** Persists a fresh token pair: refresh token first, so a crash right after never loses the rotated one. */
export async function storeTokens(t: Tokens): Promise<void> {
  await writeRefreshToken(t.refreshToken);
  setAccessToken(t.accessToken);
}

/** Forgets the session locally (memory + persisted refresh token). */
export async function clearTokens(): Promise<void> {
  setAccessToken(null);
  await clearRefreshToken();
}

let refreshing: Promise<void> | null = null;

/**
 * Exchanges the stored refresh token for a new pair. Single-flight: the API rotates the token and treats
 * reuse as theft (revokes the whole family), so concurrent callers must share one request.
 * Rejects when there is no usable session; the local session is dropped only when the server refuses
 * the token (4xx), not on a network failure, so a flaky connection does not log the user out.
 */
export function refreshSession(): Promise<void> {
  refreshing ??= (async () => {
    const refreshToken = await readRefreshToken();
    if (!refreshToken) throw new ApiError({ statusCode: 401, message: 'No session' });
    try {
      await storeTokens((await send<Tokens>('/auth/refresh', { method: 'POST', body: { refreshToken } }, null)).data as Tokens);
    } catch (e) {
      if (e instanceof ApiError && e.statusCode >= 400 && e.statusCode < 500 && e.statusCode !== 429) {
        await clearTokens();
        onSessionLost();
      }
      throw e;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Runs a call with the bearer token and, for `auth`, one refresh-and-retry on 401. */
async function call<T>(path: string, options: Options): Promise<Envelope<T>> {
  try {
    return await send<T>(path, options, getAccessToken());
  } catch (e) {
    if (!(options.auth && e instanceof ApiError && e.statusCode === 401)) throw e;
  }
  await refreshSession(); // throws if the session is gone; the caller sees that ApiError
  return send<T>(path, options, getAccessToken());
}

/** Typed request helper: unwraps the envelope, throws `ApiError`, and (for `auth`) refreshes once on 401. */
export async function request<T>(path: string, options: Options = {}): Promise<T> {
  return (await call<T>(path, options)).data as T;
}

/** Like `request` for list endpoints: the items plus the envelope's `paginate` block. */
export async function requestPaged<T>(path: string, options: Options = {}): Promise<Paged<T>> {
  const env = await call<T[]>(path, options);
  return { items: env.data ?? [], paginate: env.paginate ?? { page: 1, limit: env.data?.length ?? 0, total: env.data?.length ?? 0, totalPages: 1, hasNext: false } };
}
