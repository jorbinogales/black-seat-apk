import DirectionsOutlined from '@mui/icons-material/DirectionsOutlined';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { formatDistance, formatDuration, mapsLink, type LatLng, type Route } from '../../../app/osm';
import { useT } from '../../../i18n/locale';
import { bs } from '../../../theme/theme';
import { Button } from '../../actions/Button/Button';
import { Link } from '../../actions/Link/Link';
import { LazyOsmMap } from '../OsmMap/LazyOsmMap';

export interface ArrivalMapProps {
  /** Where the service happens: the center the customer drives to, or the address the crew comes to. */
  destination: LatLng & { label: string };
  /** Where the customer is, when known. Draws the route and the "you are here" dot. */
  origin?: LatLng | null;
  /** `directions`: the customer goes to the center ("Cómo llegar") · `place`: the crew comes to the customer ("Ubicación"). */
  mode: 'directions' | 'place';
  /** Driving route from `origin` to `destination`. */
  route?: Route | null;
  /** `loading`: asking for the location or the route · `failed`: the route service did not answer. */
  routeState?: 'idle' | 'loading' | 'ready' | 'failed';
  /** Why there is no origin, when `mode` is `directions`. */
  locationProblem?: 'denied' | 'unavailable';
}

const messages = {
  es: {
    directions: 'Cómo llegar',
    place: 'Ubicación',
    mapOf: (label: string) => `Mapa: ${label}`,
    summary: (distance: string, time: string) => `${distance} · ${time} en auto`,
    loading: 'Calculando la ruta desde tu ubicación…',
    failed: 'No pudimos calcular la ruta ahora. Ábrela en tu app de mapas.',
    denied: 'Activa la ubicación en los ajustes del teléfono para ver la ruta desde donde estás.',
    unavailable: 'No pudimos obtener tu ubicación para dibujar la ruta.',
    open: 'Abrir en mi app de mapas',
    noMap: 'El mapa no está disponible ahora.',
    credit: 'Mapa y rutas',
    copyright: '© OpenStreetMap contributors',
    here: 'Tu ubicación',
  },
  en: {
    directions: 'How to get there',
    place: 'Location',
    mapOf: (label: string) => `Map: ${label}`,
    summary: (distance: string, time: string) => `${distance} · ${time} by car`,
    loading: 'Calculating the route from your location…',
    failed: "We couldn't calculate the route right now. Open it in your maps app.",
    denied: 'Turn on location in the phone settings to see the route from where you are.',
    unavailable: "We couldn't get your location to draw the route.",
    open: 'Open in my maps app',
    noMap: 'The map is not available right now.',
    credit: 'Map and routes',
    copyright: '© OpenStreetMap contributors',
    here: 'Your location',
  },
};

/**
 * A booking's place on the map. `directions` (Detailing): the center, the driving route from the customer with
 * distance and time. `place` (Personal Washing, Towing): the chosen address. Always offers "Abrir en mi app de mapas".
 * Presentational: `ConnectedArrivalMap` supplies the position and the route.
 */
export function ArrivalMap({ destination, origin, mode, route, routeState = 'idle', locationProblem }: ArrivalMapProps) {
  const t = useT(messages);
  const [mapOk, setMapOk] = useState(true);
  const title = mode === 'directions' ? t.directions : t.place;
  const note = routeState === 'loading' ? t.loading : routeState === 'failed' ? t.failed : locationProblem === 'denied' ? t.denied : locationProblem === 'unavailable' ? t.unavailable : '';

  return (
    <Box component="section" aria-label={title} sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Typography variant="h4" component="h2">
        {title}
      </Typography>
      {mapOk ? (
        <LazyOsmMap
          label={t.mapOf(destination.label)}
          center={destination}
          ratio={1.4}
          cooperativeGestures
          fit
          markers={[{ id: 'destination', lat: destination.lat, lng: destination.lng, label: destination.label }, ...(origin ? [{ id: 'origin', lat: origin.lat, lng: origin.lng, label: t.here, tone: 'user' as const }] : [])]}
          route={route?.line}
          onUnavailable={() => setMapOk(false)}
        />
      ) : (
        <Typography variant="caption" role="status" sx={{ display: 'flex', gap: 1.5, color: bs.text.secondary }}>
          <InfoOutlined aria-hidden sx={{ fontSize: 16, mt: '1px' }} />
          {t.noMap}
        </Typography>
      )}
      {routeState === 'ready' && route && (
        <Typography variant="label" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {t.summary(formatDistance(route.distance), formatDuration(route.duration))}
        </Typography>
      )}
      {note && (
        <Typography variant="body2" role="status" sx={{ color: bs.text.secondary }}>
          {note}
        </Typography>
      )}
      <Box>
        <Button variant="secondary" size="md" href={mapsLink(destination, destination.label, origin)} startIcon={<DirectionsOutlined />}>
          {t.open}
        </Button>
      </Box>
      <Typography variant="caption" sx={{ color: bs.text.secondary }}>
        {t.credit}:{' '}
        <Link variant="inline" size="sm" href="https://www.openstreetmap.org/copyright" external>
          {t.copyright}
        </Link>
      </Typography>
    </Box>
  );
}
