import { Capacitor } from '@capacitor/core';

/*
 * Free, key-less map services (all OpenStreetMap data, © OpenStreetMap contributors):
 *  - tiles: OpenFreeMap (see `OsmMap`) · search and reverse geocoding: Photon (komoot) · routes: OSRM.
 * ponytail: Photon's and OSRM's public demo servers are fair-use only (no SLA, no heavy traffic). Before launch point
 * PHOTON_URL / OSRM_URL at our own instances, or at OpenRouteService / a paid geocoder with a key.
 */
const PHOTON_URL = 'https://photon.komoot.io';
const OSRM_URL = 'https://router.project-osrm.org';

export interface LatLng {
  lat: number;
  lng: number;
}

/** South Florida: where the map starts when there is no location yet. */
export const MIAMI: LatLng = { lat: 25.7617, lng: -80.1918 };

/** An address as the form uses it, plus where it is on the map. */
export interface Place extends LatLng {
  id: string;
  /** One line for the suggestion list: "Doral Central Park, 3005 NW 87th Ave, Doral, Florida". */
  label: string;
  line1: string;
  city: string;
  zip: string;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: { osm_type?: string; osm_id?: number; name?: string; housenumber?: string; street?: string; postcode?: string; city?: string; district?: string; county?: string; state?: string };
}

/** Photon GeoJSON feature → form fields. A street result has only `name`; a house or a place has `street` (+ `housenumber`). */
export function parsePhotonFeature(f: PhotonFeature): Place {
  const p = f.properties;
  const [lng, lat] = f.geometry.coordinates;
  const line1 = p.street ? [p.housenumber, p.street].filter(Boolean).join(' ') : (p.name ?? '');
  const city = p.city ?? p.district ?? p.county ?? '';
  const label = [...new Set([p.name, line1, city, p.state].filter(Boolean))].join(', ');
  return { id: `${p.osm_type ?? ''}${p.osm_id ?? `${lat},${lng}`}`, label, line1, city, zip: p.postcode ?? '', lat, lng };
}

async function photon(path: string, signal?: AbortSignal): Promise<Place[]> {
  const res = await fetch(`${PHOTON_URL}${path}`, { signal });
  if (!res.ok) throw new Error(`photon ${res.status}`);
  const body = (await res.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>(); // Photon returns one entry per street segment: same label, show it once
  return (body.features ?? []).map(parsePhotonFeature).filter((p) => !seen.has(p.label) && seen.add(p.label));
}

/** Address search, biased to `near` (the customer's position or Miami). */
export const searchPlaces = (query: string, near: LatLng = MIAMI, signal?: AbortSignal) =>
  photon(`/api/?q=${encodeURIComponent(query)}&limit=5&lat=${near.lat}&lon=${near.lng}`, signal);

/** The address at a point. `null` when the point has none (open water, a field). */
export const reversePlace = async (at: LatLng, signal?: AbortSignal): Promise<Place | null> => (await photon(`/reverse?lat=${at.lat}&lon=${at.lng}`, signal))[0] ?? null;

export interface Route {
  /** Meters. */
  distance: number;
  /** Seconds. */
  duration: number;
  /** `[lng, lat]` points, in driving order. */
  line: [number, number][];
}

/** Driving route between two points, or `null` when OSRM finds none. */
export async function fetchRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<Route | null> {
  const res = await fetch(`${OSRM_URL}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`, { signal });
  if (!res.ok) throw new Error(`osrm ${res.status}`);
  const body = (await res.json()) as { routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
  const r = body.routes?.[0];
  return r ? { distance: r.distance, duration: r.duration, line: r.geometry.coordinates } : null;
}

/** "12.4 mi" (Miami is miles). */
export const formatDistance = (meters: number) => `${(meters / 1609.344).toFixed(meters < 16093 ? 1 : 0)} mi`;

/** "23 min" or "1 h 05 min". */
export function formatDuration(seconds: number) {
  const min = Math.max(1, Math.round(seconds / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`;
}

/**
 * Universal "open in my maps app" link. Android: a `geo:` intent (the phone's map app picks it up; Capacitor hands
 * unknown schemes to the system). Anywhere else: OpenStreetMap, with directions from `from` when known.
 */
export function mapsLink(to: LatLng, label: string, from?: LatLng | null) {
  if (Capacitor.getPlatform() === 'android') return `geo:${to.lat},${to.lng}?q=${to.lat},${to.lng}(${encodeURIComponent(label)})`;
  if (from) return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from.lat}%2C${from.lng}%3B${to.lat}%2C${to.lng}`;
  return `https://www.openstreetmap.org/?mlat=${to.lat}&mlon=${to.lng}#map=17/${to.lat}/${to.lng}`;
}
