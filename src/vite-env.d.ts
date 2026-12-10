/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend origin without path, e.g. http://10.0.2.2:3000 (emulator) or https://api.example.com. */
  readonly VITE_API_URL?: string;
  /** Public app identifier (`x-api-key`). Embedded in the bundle: it names the app, it is not a user secret. */
  readonly VITE_API_KEY?: string;
  /** Stripe publishable key (pk_test_… / pk_live_…). Public by design. */
  readonly VITE_STRIPE_PUBLISHABLE_KEY?: string;
  /** WhatsApp number for Perfil › Ayuda, digits with country code (e.g. 13055550100). Unset hides Ayuda. */
  readonly VITE_SUPPORT_WHATSAPP?: string;
}
