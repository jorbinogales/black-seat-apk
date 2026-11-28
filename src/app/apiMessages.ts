import { ApiError } from '../api/client';
import type { Messages } from '../i18n/locale';

/** User-facing copy for API failures (the API's own messages are English and for developers). */
export const apiMessages = {
  es: {
    offlineTitle: 'Sin conexión',
    offline: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    tooManyTitle: 'Demasiados intentos',
    tooMany: (s: number | null) => (s ? `Espera ${s} s antes de intentarlo de nuevo.` : 'Espera un momento antes de intentarlo de nuevo.'),
    genericTitle: 'Algo salió mal',
    generic: 'No pudimos completar la acción. Inténtalo de nuevo en unos minutos.',
    emailInvalid: 'Escribe un correo válido, por ejemplo nombre@correo.com.',
    emailTaken: 'Este correo ya está registrado. Inicia sesión o usa otro correo.',
    passwordLength: 'La contraseña debe tener entre 10 y 128 caracteres.',
    nameAndSurname: 'Escribe tu nombre y apellido.',
    phoneInvalid: 'Revisa el teléfono e inténtalo de nuevo.',
    profileTitle: 'Tu perfil',
    loadErrorTitle: 'No pudimos cargar tu perfil',
    retry: 'Reintentar',
  },
  en: {
    offlineTitle: 'No connection',
    offline: "We couldn't reach the server. Check your connection and try again.",
    tooManyTitle: 'Too many attempts',
    tooMany: (s: number | null) => (s ? `Wait ${s} s before trying again.` : 'Wait a moment before trying again.'),
    genericTitle: 'Something went wrong',
    generic: "We couldn't complete that. Try again in a few minutes.",
    emailInvalid: 'Enter a valid email, for example name@email.com.',
    emailTaken: 'This email is already registered. Sign in or use another email.',
    passwordLength: 'Your password must be 10 to 128 characters long.',
    nameAndSurname: 'Enter your first and last name.',
    phoneInvalid: 'Check the phone number and try again.',
    profileTitle: 'Your profile',
    loadErrorTitle: "We couldn't load your profile",
    retry: 'Try again',
  },
} satisfies Messages<unknown>;

export type ApiMessages = (typeof apiMessages)['es'];
export type Alert = { title: string; message: string };

/** Alert for failures that are not about a single field: offline, rate limit, server error. */
export function alertFor(e: unknown, t: ApiMessages): Alert {
  if (e instanceof ApiError) {
    if (e.isNetwork) return { title: t.offlineTitle, message: t.offline };
    if (e.statusCode === 429) return { title: t.tooManyTitle, message: t.tooMany(e.retryAfter) };
  }
  return { title: t.genericTitle, message: t.generic };
}

/** Maps API validation `errors[].field` to the screen's field names with localized text. */
export function fieldErrorsFor<K extends string>(e: unknown, map: Record<string, { key: K; message: string }>): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  if (e instanceof ApiError && e.statusCode === 400) {
    for (const fe of e.errors) {
      const target = map[fe.field];
      if (target) out[target.key] = target.message;
    }
  }
  return out;
}
