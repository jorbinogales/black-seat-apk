import { ArrivalMap } from './ArrivalMap';
import type { ConnectedArrivalMapProps } from '../../../app/ConnectedArrivalMap';

/** Storybook stand-in for `ConnectedArrivalMap`: a made-up origin and route, no location prompt and no routing service. */
export function StaticArrivalMap({ destination, mode }: ConnectedArrivalMapProps) {
  const origin = { lat: destination.lat + 0.05, lng: destination.lng + 0.03 };
  return (
    <ArrivalMap
      destination={destination}
      mode={mode}
      origin={mode === 'directions' ? origin : null}
      routeState={mode === 'directions' ? 'ready' : 'idle'}
      route={mode === 'directions' ? { distance: 9100, duration: 960, line: [[origin.lng, origin.lat], [destination.lng + 0.03, destination.lat + 0.02], [destination.lng, destination.lat]] } : null}
    />
  );
}
