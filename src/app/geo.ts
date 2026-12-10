import { useCallback, useEffect, useRef, useState } from 'react';
import type { LatLng } from './osm';

/** `denied`: the person said no (or the system blocks it). `unavailable`: no GPS, no signal or it timed out. */
export type LocationStatus = 'idle' | 'locating' | 'ready' | 'denied' | 'unavailable';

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
    setState((s) => ({ ...s, status: 'locating' }));
    navigator.geolocation.getCurrentPosition(
      (p) => alive.current && setState({ status: 'ready', position: { lat: p.coords.latitude, lng: p.coords.longitude } }),
      (e) => alive.current && setState((s) => ({ ...s, status: e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable' })),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  }, []);

  useEffect(() => {
    alive.current = true;
    if (auto) request();
    return () => {
      alive.current = false;
    };
  }, [auto, request]);

  return { ...state, request };
}
