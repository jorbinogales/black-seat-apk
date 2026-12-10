import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import MuiSkeleton from '@mui/material/Skeleton';
import { SkeletonCard, SkeletonGroup, SkeletonText } from '../components/feedback/Skeleton';
import { bs } from '../theme/theme';
import { layout, radius } from '../theme/tokens';

type Kind = 'form' | 'cards';

const gutter = { px: `${layout.gutter.mobile}px` };
const Bar = () => (
  <Box sx={{ ...gutter, pt: `calc(16px + ${layout.safeAreaTop})`, pb: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
    <MuiSkeleton variant="circular" width={40} height={40} />
    <MuiSkeleton variant="text" height={24} width="45%" />
  </Box>
);
const Pill = ({ h = layout.controlHeight.lg }: { h?: number }) => <MuiSkeleton variant="rounded" height={h} sx={{ borderRadius: `${radius.pill}px` }} />;
const Field = () => (
  <Box>
    <MuiSkeleton variant="text" height={14} width="30%" />
    <MuiSkeleton variant="rounded" height={layout.fieldHeight} sx={{ borderRadius: `${radius.md}px` }} />
  </Box>
);

const layouts: Record<Kind, () => ReactNode> = {
  form: () => (
    <>
      <Bar />
      <Box sx={{ ...gutter, display: 'flex', flexDirection: 'column', gap: 5 }}>
        <MuiSkeleton variant="text" height={28} width="60%" />
        <SkeletonText lines={2} />
        <Field />
        <Field />
        <Field />
        <Box sx={{ mt: 3 }}><Pill /></Box>
      </Box>
    </>
  ),
  cards: () => (
    <>
      <Bar />
      <Box sx={{ ...gutter, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </Box>
    </>
  ),
};

/** Placeholder shaped like the screen that is about to appear. */
export function ScreenSkeleton({ kind = 'form' }: { kind?: Kind }) {
  return (
    <Box sx={{ flex: 1, backgroundColor: bs.surface.canvas }}>
      <SkeletonGroup>{layouts[kind]()}</SkeletonGroup>
    </Box>
  );
}
