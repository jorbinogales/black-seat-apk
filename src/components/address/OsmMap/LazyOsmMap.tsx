import MuiSkeleton from '@mui/material/Skeleton';
import { lazy, Suspense } from 'react';
import { radius } from '../../../theme/tokens';
import { SkeletonGroup } from '../../feedback/Skeleton/Skeleton';
import type { OsmMapProps } from './OsmMap';

// MapLibre is heavy (WebGL, ~800 KB): it loads only when a screen with a map opens.
const OsmMap = lazy(() => import('./OsmMap').then((m) => ({ default: m.OsmMap })));

/** `OsmMap` loaded on demand, with a skeleton of the same shape while it loads. */
export function LazyOsmMap(props: OsmMapProps) {
  return (
    <Suspense
      fallback={
        <SkeletonGroup>
          <MuiSkeleton variant="rounded" animation="wave" sx={{ width: '100%', height: 'auto', aspectRatio: String(props.ratio ?? 4 / 3), borderRadius: `${radius.lg}px` }} />
        </SkeletonGroup>
      }
    >
      <OsmMap {...props} />
    </Suspense>
  );
}
