import { useCallback, useEffect, useRef, useState } from 'react';
import { AddressPicker, type AddressValue } from '../components/address/AddressPicker/AddressPicker';
import { LazyOsmMap } from '../components/address/OsmMap/LazyOsmMap';
import { Button } from '../components/actions/Button/Button';
import { BottomSheet } from '../components/overlays/BottomSheet/BottomSheet';
import { GuidedTour } from '../components/overlays/GuidedTour/GuidedTour';
import { useT } from '../i18n/locale';
import { openLocationSettings, useCurrentPosition } from './geo';

import { MIAMI, reversePlace, searchPlaces, type LatLng, type Place } from './osm';

const messages = {
  es: {
    map: 'Mapa para elegir dónde es el servicio',
    offTitle: 'Activa tu ubicación',
    off: 'Para reservar necesitamos saber dónde estás. Activa la ubicación del teléfono y vuelve a la app.',
    turnOn: 'Activar ubicación',
    tour: [
      { target: 'where-map', title: 'Tu ubicación', body: 'Te ubicamos automáticamente. Mueve el mapa para dejar el pin justo donde está tu auto.' },
      { target: 'where-search', title: '¿Es otra dirección?', body: 'Escribe la calle o un lugar y elige el resultado.' },
      { target: 'where-mine', title: 'Volver a tu ubicación', body: 'Si moviste el mapa, toca aquí para volver a donde estás.' },
    ],
  },
  en: {
    map: 'Map to choose where the service takes place',
    offTitle: 'Turn on your location',
    off: 'To book we need to know where you are. Turn on the phone location and come back to the app.',
    turnOn: 'Turn on location',
    tour: [
      { target: 'where-map', title: 'Your location', body: 'We find you automatically. Move the map to put the pin right where your car is.' },
      { target: 'where-search', title: 'A different address?', body: 'Type the street or a place and pick the result.' },
      { target: 'where-mine', title: 'Back to your location', body: 'If you moved the map, tap here to go back to where you are.' },
    ],
  },
};

const SEARCH_DEBOUNCE_MS = 450; // the public geocoder is fair-use: never one request per keystroke
const SAME_PLACE_M = 150;

/** Meters between two points (haversine). */
export function distanceM(a: LatLng, b: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export interface ConnectedAddressPickerProps {
  value: AddressValue;
  /** Patch of the address: fields, coordinates, or both. `lat`/`lng` come as `undefined` when they no longer apply. */
  onChange: (patch: Partial<AddressValue>) => void;
  error?: string;
}

/**
 * Wires `AddressPicker` to the phone and the free OpenStreetMap services:
 * asks for the location permission on arrival → the current address is the default (reverse geocoding) →
 * the person can move the pin (the address is looked up when the finger lifts), search another address or tap
 * "Usar mi ubicación". Offline or without WebGL the map goes away and the three fields keep working.
 */
export function ConnectedAddressPicker({ value, onChange, error }: ConnectedAddressPickerProps) {
  const t = useT(messages);
  const geo = useCurrentPosition();
  const [mapOk, setMapOk] = useState(true);
  const [target, setTarget] = useState<{ at: LatLng; key: number }>(() => ({ at: value.lat !== undefined && value.lng !== undefined ? { lat: value.lat, lng: value.lng } : MIAMI, key: 0 }));
  const [resolving, setResolving] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [searchState, setSearchState] = useState({ busy: false, failed: false });
  // Once the person edits, moves the pin or searches, the current location no longer overwrites the address.
  const touched = useRef(false);
  const lookup = useRef<AbortController | null>(null);
  const current = useRef(value);
  current.current = value;

  const flyTo = useCallback((at: LatLng) => setTarget((cur) => ({ at, key: cur.key + 1 })), []);

  /** The address under a point: fills the fields. Keeps the pin even if the geocoder is down. */
  const addressAt = useCallback(
    async (at: LatLng) => {
      lookup.current?.abort();
      const ctl = (lookup.current = new AbortController());
      setResolving(true);
      try {
        const place = await reversePlace(at, ctl.signal);
        onChange(place ? { line1: place.line1, city: place.city, zip: place.zip, lat: at.lat, lng: at.lng } : { lat: at.lat, lng: at.lng });
      } catch {
        if (!ctl.signal.aborted) onChange({ lat: at.lat, lng: at.lng });
      } finally {
        if (!ctl.signal.aborted) setResolving(false);
      }
    },
    [onChange],
  );

  // A new position fix (arrival, or "Usar mi ubicación"): it becomes the address unless the person already chose another.
  useEffect(() => {
    const here = geo.position;
    if (!here || touched.current) return;
    const v = current.current;
    const remembered = v.lat !== undefined && v.lng !== undefined ? { lat: v.lat, lng: v.lng } : null;
    flyTo(here);
    // Same place as the remembered address: keep it (it has the house number; the geocoder often does not).
    if (remembered && v.line1 && distanceM(remembered, here) < SAME_PLACE_M) return;
    void addressAt(here);
  }, [geo.position, flyTo, addressAt]);

  // Search with a pause after typing.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearchState({ busy: false, failed: false });
      return;
    }
    const ctl = new AbortController();
    setSearchState({ busy: true, failed: false });
    const timer = setTimeout(async () => {
      try {
        setResults(await searchPlaces(q, geo.position ?? target.at, ctl.signal));
        setSearchState({ busy: false, failed: false });
      } catch {
        if (!ctl.signal.aborted) setSearchState({ busy: false, failed: true });
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
    // `geo.position` and `target` only bias the ranking; they must not restart the search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const pick = (id: string) => {
    const place = results.find((r) => r.id === id);
    if (!place) return;
    touched.current = true;
    lookup.current?.abort();
    setResolving(false);
    setQuery('');
    flyTo(place);
    onChange({ line1: place.line1, city: place.city, zip: place.zip, lat: place.lat, lng: place.lng });
  };

  const useMyLocation = () => {
    touched.current = false;
    geo.request();
  };

  // Phone location off (Android app): a blocking sheet before the map. It closes by itself once location is back on.
  if (geo.status === 'off')
    return (
      <BottomSheet
        open
        dismissible={false}
        onClose={() => {}}
        title={t.offTitle}
        description={t.off}
        actions={
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => {
              touched.current = false;
              openLocationSettings();
            }}
          >
            {t.turnOn}
          </Button>
        }
      />
    );

  return (
    <>
      <AddressPicker
        value={value}
        error={error}
        status={geo.status}
        onUseMyLocation={useMyLocation}
        resolving={resolving}
        onChange={(patch) => {
          touched.current = true;
          // With a map the pin is the truth and the text only names it; without one a typed address has no coordinates.
          onChange(mapOk ? patch : { ...patch, lat: undefined, lng: undefined });
        }}
        search={{ query, onQuery: setQuery, results: results.map((r) => ({ id: r.id, label: r.label })), ...searchState, onPick: pick }}
        mapUnavailable={!mapOk}
        map={
          mapOk ? (
            <LazyOsmMap
              label={t.map}
              center={target.at}
              recenterKey={target.key}
              ratio={1.3}
              centerPin
              onMoveEnd={(c) => {
                touched.current = true;
                void addressAt(c);
              }}
              onUnavailable={() => setMapOk(false)}
            />
          ) : undefined
        }
      />
      <GuidedTour id="location" steps={t.tour} enabled={geo.status !== 'locating'} />
    </>
  );
}
