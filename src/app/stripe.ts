import { loadStripe, type Appearance, type Stripe } from '@stripe/stripe-js';
import { useColorScheme } from '@mui/material/styles';
import { useMemo } from 'react';
import { color, fontFamily, radius } from '../theme/tokens';

const envKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ?? '';
let stripe: Promise<Stripe | null> | null = null;

/**
 * Stripe.js, loaded once. The publishable key comes from the app env; the API also returns one with every
 * PaymentIntent. They must be the same account or confirmation fails, so a mismatch is flagged in development.
 */
export function getStripe(apiKey?: string | null): Promise<Stripe | null> {
  if (import.meta.env.DEV && apiKey && envKey && apiKey !== envKey) console.warn('Stripe publishable key in .env.local differs from the one the API returned: payments will fail.');
  // A failed load (offline) is not cached, so the retry button can try again.
  stripe ??= loadStripe(envKey || apiKey || '').catch((e: unknown) => {
    stripe = null;
    throw e;
  });
  return stripe;
}

/** Stripe Elements `appearance` built from the app tokens for the current light/dark scheme. */
export function useStripeAppearance(): Appearance {
  const { mode, systemMode } = useColorScheme();
  const scheme = (mode === 'system' ? systemMode : mode) === 'dark' ? 'dark' : 'light';
  return useMemo(() => {
    const c = color[scheme];
    return {
      theme: scheme === 'dark' ? 'night' : 'stripe',
      variables: {
        colorPrimary: c.brand.primary,
        colorBackground: c.surface.subtle,
        colorText: c.text.primary,
        colorTextSecondary: c.text.secondary,
        colorTextPlaceholder: c.text.disabled,
        colorDanger: c.status.danger.solid,
        colorSuccess: c.status.success.solid,
        fontFamily: fontFamily.sans,
        borderRadius: `${radius.md}px`,
        spacingUnit: '4px',
      },
      rules: {
        '.Input': { backgroundColor: c.surface.subtle, border: `1px solid ${c.border.field}`, boxShadow: 'none' },
        '.Input:focus': { border: `1px solid ${c.focus.ring}`, boxShadow: `0 0 0 1px ${c.focus.ring}` },
        '.Input--invalid': { border: `1px solid ${c.status.danger.solid}`, boxShadow: 'none' },
        '.Label': { color: c.text.secondary, fontWeight: '600' },
        '.Tab, .Block': { backgroundColor: c.surface.raised, border: `1px solid ${c.border.subtle}`, boxShadow: 'none' },
        '.Tab--selected': { border: `1px solid ${c.selection.border}`, backgroundColor: c.selection.bg },
      },
    } satisfies Appearance;
  }, [scheme]);
}
