import { useCallback, useEffect, useRef, useState } from 'react';
import type { LatLng } from './osm';

/**
 * `denied`: the person said no. `off`: the phone's location switch is off (Android app only).
 * `unavailable`: no GPS, no signal or it timed out.
 */
export type LocationStatus = 'idle' | 'locating' | 'ready' | 'denied' | 'off' | 'unavailable';

/** Native bridge from MainActivity (Android app only; undefined in the browser). */
const native = () => (window as Window & { BsNative?: { isLocationEnabled(): boolean; openLocationSettings(): void } }).BsNative;

/** Opens the system location settings (Android). Returns false where that is not possible (browser). */
export function openLocationSettings(): boolean {
  const n = native();
  if (!n) return false;
  n.openLocationSettings();
  return true;
}

/**
 * The device's current position through the browser's Geolocation API. In the Android app the WebView asks the
 * system for the permission the first time (Capacitor bridges it; the manifest declares ACCESS_*_LOCATION).
 * `request()` asks again (the "Usar mi ubicación" button). `position` is a new object on every fix.
 */
export function useCurrentPosition(auto = true) {
  const [state, setState] = useState<{ status: LocationStatus; position: LatLng | null }>({ status: 'idle', position: null });
  const alive = useRef(true);

  const request = useCallback(() => {
    if (!('geolocation' in navigator)) return setState((s) => ({ ...s, status: 'unavailable' }));
    if (native()?.isLocationEnabled() === false) return setState((s) => ({ ...s, status: 'off' }));
    setState((s) => ({ ...s, status: 'locating' }));
    const ok = (p: GeolocationPosition) => alive.current && setState({ status: 'ready', position: { lat: p.coords.latitude, lng: p.coords.longitude } });
    const fail = (e: GeolocationPositionError) => alive.current && setState((s) => ({ ...s, status: e.code === e.PERMISSION_DENIED ? 'denied' : native()?.isLocationEnabled() === false ? 'off' : 'unavailable' }));
    // GPS first; if it cannot get a fix (indoors), fall back to the network position.
    navigator.geolocation.getCurrentPosition(ok, (e) => (e.code === e.PERMISSION_DENIED ? fail(e) : navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 })), { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
  }, []);

  // Back from the system settings with the location just turned on: try again by itself.
  const status = state.status;
  useEffect(() => {
    if (status !== 'off' && status !== 'unavailable') return;
    const onVisible = () => document.visibilityState === 'visible' && native()?.isLocationEnabled() && request();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [status, request]);

  useEffect(() => {
    alive.current = true;
    if (auto) request();
    return () => {
      alive.current = false;
    };
  }, [auto, request]);

  return { ...state, request };
}
