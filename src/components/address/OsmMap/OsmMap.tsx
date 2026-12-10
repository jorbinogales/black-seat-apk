import PlaceRounded from '@mui/icons-material/PlaceRounded';
import Box from '@mui/material/Box';
import { useColorScheme } from '@mui/material/styles';
import { LngLatBounds, Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// Vite bundles the worker as its own asset (MapLibre builds its path at run time, which the bundler cannot see).
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useRef } from 'react';
import type { LatLng } from '../../../app/osm';
import { bs } from '../../../theme/theme';
import { radius } from '../../../theme/tokens';

setWorkerUrl(workerUrl);

/** OpenFreeMap vector styles: free, no key. Their attribution (OpenFreeMap · OpenMapTiles · OpenStreetMap) is shown on the map. */
const STYLE = { light: 'https://tiles.openfreemap.org/styles/liberty', dark: 'https://tiles.openfreemap.org/styles/dark' };

export interface MapMarker extends LatLng {
  id: string;
  /** Accessible name of the marker. */
  label: string;
  /** `place`: where the service happens (orange) · `user`: where you are (blue). */
  tone?: 'place' | 'user';
}

export interface OsmMapProps {
  /** Accessible name of the map region ("Mapa de la ubicación del servicio"). */
  label: string;
  /** Where the map starts. */
  center: LatLng;
  zoom?: number;
  /** Change this number to fly to `center` again (the "Usar mi ubicación" button, a picked search result). */
  recenterKey?: number;
  markers?: MapMarker[];
  /** Route line, `[lng, lat]` points. */
  route?: [number, number][];
  /** Zoom to show every marker and the route. */
  fit?: boolean;
  /** Picker mode: a pin fixed at the middle of the map; the person moves the map under it. */
  centerPin?: boolean;
  /** Picker mode: the map center after the person stops dragging or zooming (not after programmatic moves). */
  onMoveEnd?: (center: LatLng) => void;
  /** `false` freezes the map (a thumbnail). */
  interactive?: boolean;
  /** Needs two fingers to move the map: the page keeps scrolling with one. For maps inside a long page. */
  cooperativeGestures?: boolean;
  /** Width ÷ height. */
  ratio?: number;
  /** The map could not start (no WebGL) or its style did not load (offline). The parent shows its fallback. */
  onUnavailable?: () => void;
}

/** A CSS color (`var(--…)`) as the `rgb()` MapLibre paint properties need. */
function resolveColor(host: HTMLElement, css: string) {
  const probe = document.createElement('span');
  probe.style.color = css;
  host.appendChild(probe);
  const rgb = getComputedStyle(probe).color;
  probe.remove();
  return rgb;
}

function markerElement(m: MapMarker) {
  const el = document.createElement('div');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', m.label);
  Object.assign(el.style, {
    width: '22px',
    height: '22px',
    borderRadius: '50%',
    background: m.tone === 'user' ? bs.status.info.solid : bs.brand.primary,
    border: `3px solid ${bs.surface.canvas}`,
    boxShadow: bs.elevation.e2,
  });
  return el;
}

/**
 * Real map: MapLibre GL with OpenFreeMap tiles (OpenStreetMap data). Follows the light/dark scheme, shows markers and a
 * route, and in picker mode keeps a pin at its center. Heavy (WebGL): import it with `React.lazy`.
 */
export function OsmMap({ label, center, zoom = 15, recenterKey, markers = [], route, fit = false, centerPin = false, onMoveEnd, interactive = true, cooperativeGestures = false, ratio = 4 / 3, onUnavailable }: OsmMapProps) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const { colorScheme } = useColorScheme();
  const style = colorScheme === 'dark' ? STYLE.dark : STYLE.light;
  const appliedStyle = useRef(style);
  // Latest props for handlers registered once.
  const live = useRef({ onMoveEnd, onUnavailable, route, center });
  live.current = { onMoveEnd, onUnavailable, route, center };

  const drawRoute = () => {
    const m = map.current;
    if (!m || !host.current) return;
    const data = { type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: live.current.route ?? [] } };
    const source = m.getSource('route') as GeoJSONSource | undefined;
    if (source) return source.setData(data);
    m.addSource('route', { type: 'geojson', data });
    const line = { 'line-cap': 'round', 'line-join': 'round' } as const;
    m.addLayer({ id: 'route-casing', type: 'line', source: 'route', layout: line, paint: { 'line-color': resolveColor(host.current, bs.surface.canvas), 'line-width': 9 } });
    m.addLayer({ id: 'route', type: 'line', source: 'route', layout: line, paint: { 'line-color': resolveColor(host.current, bs.brand.primary), 'line-width': 5 } });
  };

  useEffect(() => {
    if (!host.current) return;
    let m: MapLibreMap;
    try {
      m = new MapLibreMap({
        container: host.current,
        style: appliedStyle.current,
        center: [live.current.center.lng, live.current.center.lat],
        zoom,
        interactive,
        cooperativeGestures,
        attributionControl: { compact: false },
      });
    } catch {
      live.current.onUnavailable?.(); // no WebGL
      return;
    }
    map.current = m;
    let loaded = false;
    m.on('load', () => (loaded = true));
    m.on('error', () => !loaded && live.current.onUnavailable?.()); // the style could not be fetched: offline
    m.on('style.load', () => {
      try {
        drawRoute();
      } catch {
        /* the style is being replaced; the next style.load draws it */
      }
    });
    m.on('moveend', (e) => {
      if (!e.originalEvent) return; // only what the person did
      const c = m.getCenter();
      live.current.onMoveEnd?.({ lat: c.lat, lng: c.lng });
    });
    return () => {
      m.remove();
      map.current = null;
    };
    // The map is created once; everything else is synced by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map.current || style === appliedStyle.current) return;
    appliedStyle.current = style;
    map.current.setStyle(style);
  }, [style]);

  useEffect(() => {
    if (recenterKey === undefined) return;
    const m = map.current;
    if (m) m.flyTo({ center: [live.current.center.lng, live.current.center.lat], zoom: Math.max(m.getZoom(), 16) });
  }, [recenterKey]);

  const markersKey = markers.map((m) => `${m.id}:${m.lat},${m.lng}:${m.tone ?? ''}`).join('|');
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const made = markers.map((mk) => new Marker({ element: markerElement(mk) }).setLngLat([mk.lng, mk.lat]).addTo(m));
    return () => made.forEach((x) => x.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markersKey]);

  const routeKey = route ? `${route.length}:${route[0]?.join()}:${route[route.length - 1]?.join()}` : '';
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const run = () => {
      try {
        drawRoute();
      } catch {
        /* style not ready: style.load draws it */
      }
    };
    if (m.isStyleLoaded()) run();
    else m.once('style.load', run);
    if (fit && (markers.length || route?.length)) {
      const bounds = new LngLatBounds();
      markers.forEach((mk) => bounds.extend([mk.lng, mk.lat]));
      route?.forEach((p) => bounds.extend(p));
      m.fitBounds(bounds, { padding: 48, maxZoom: 16, duration: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey, markersKey, fit]);

  return (
    <Box role="region" aria-label={label} sx={{ position: 'relative', width: '100%', aspectRatio: String(ratio), borderRadius: `${radius.lg}px`, overflow: 'hidden', border: `1px solid ${bs.border.subtle}`, backgroundColor: bs.surface.subtle }}>
      {/* MapLibre styles its container (`position: relative`): an inner div keeps the map filling the frame. */}
      <Box sx={{ position: 'absolute', inset: 0 }}>
        <div ref={host} style={{ width: '100%', height: '100%' }} />
      </Box>
      {centerPin && (
        // The pin's tip sits on the exact center of the map.
        <PlaceRounded aria-hidden sx={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -100%)', fontSize: 44, color: bs.brand.primary, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.45))', pointerEvents: 'none' }} />
      )}
    </Box>
  );
}
