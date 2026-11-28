import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

/**
 * Session tokens. The access token lives in memory only (15 min, re-obtainable). The refresh token
 * is the long-lived credential and is persisted through Android Keystore-backed storage
 * (RSA key in the Keystore wraps the value kept in app-private SharedPreferences).
 * ponytail: on the web build (Vite dev, Storybook) the plugin falls back to localStorage - dev only;
 * the shipped APK is Android. No biometric/user-auth binding on the key; add if the threat model needs it.
 */
const REFRESH_KEY = 'bs.refreshToken';

let accessToken: string | null = null;
export const getAccessToken = () => accessToken;
export const setAccessToken = (t: string | null) => {
  accessToken = t;
};

export async function readRefreshToken(): Promise<string | null> {
  try {
    const { value } = await SecureStoragePlugin.get({ key: REFRESH_KEY });
    return value || null;
  } catch {
    return null; // plugin throws "Item with given key does not exist"
  }
}

export async function writeRefreshToken(token: string): Promise<void> {
  await SecureStoragePlugin.set({ key: REFRESH_KEY, value: token });
}

export async function clearRefreshToken(): Promise<void> {
  try {
    await SecureStoragePlugin.remove({ key: REFRESH_KEY });
  } catch {
    /* already absent */
  }
}
