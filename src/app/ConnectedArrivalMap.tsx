import { useEffect, useState } from 'react';
import { ArrivalMap, type ArrivalMapProps } from '../components/address/ArrivalMap/ArrivalMap';
import { useCurrentPosition } from './geo';
import { fetchRoute, type Route } from './osm';

export type ConnectedArrivalMapProps = Pick<ArrivalMapProps, 'destination' | 'mode'>;

/**
 * `ArrivalMap` with the phone's position and the OSRM route. Only `directions` (Detailing: the customer goes to the
 * center) asks for the location; `place` just shows the pin.
 */
export function ConnectedArrivalMap({ destination, mode }: ConnectedArrivalMapProps) {
  const geo = useCurrentPosition(mode === 'directions');
  const [route, setRoute] = useState<{ route: Route | null; state: 'loading' | 'ready' | 'failed' } | null>(null);
  const { lat, lng } = destination;

  useEffect(() => {
    const from = geo.position;
    if (mode !== 'directions' || !from) return;
    const ctl = new AbortController();
    setRoute({ route: null, state: 'loading' });
    fetchRoute(from, { lat, lng }, ctl.signal)
      .then((r) => setRoute({ route: r, state: r ? 'ready' : 'failed' }))
      .catch(() => ctl.signal.aborted || setRoute({ route: null, state: 'failed' }));
    return () => ctl.abort();
  }, [mode, geo.position, lat, lng]);

  const locating = mode === 'directions' && (geo.status === 'idle' || geo.status === 'locating');
  return (
    <ArrivalMap
      destination={destination}
      mode={mode}
      origin={mode === 'directions' ? geo.position : null}
      route={route?.route}
      routeState={locating ? 'loading' : (route?.state ?? 'idle')}
      locationProblem={geo.status === 'denied' ? 'denied' : geo.status === 'unavailable' || geo.status === 'off' ? 'unavailable' : undefined}
    />
  );
}
