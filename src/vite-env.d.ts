/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend origin without path, e.g. http://10.0.2.2:3000 (emulator) or https://api.example.com. */
  readonly VITE_API_URL?: string;
  /** Public app identifier (`x-api-key`). Embedded in the bundle: it names the app, it is not a user secret. */
  readonly VITE_API_KEY?: string;
}
