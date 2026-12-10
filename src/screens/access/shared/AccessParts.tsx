import Box, { type BoxProps } from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { bs } from '../../../theme/theme';
import { layout } from '../../../theme/tokens';

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Screen root: a flex column that fills the device frame's scroll area. */
export function ScreenRoot({ children, sx, ...rest }: BoxProps) {
  return (
    <Box sx={[{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: '100%' }, ...(Array.isArray(sx) ? sx : [sx])]} {...rest}>
      {children}
    </Box>
  );
}

/** Padded content column between TopBar and the bottom action. `noTopBar` adds the status-bar offset. */
export function ScreenBody({ children, noTopBar = false, sx, ...rest }: BoxProps & { noTopBar?: boolean }) {
  return (
    <Box
      sx={[
        {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          px: `${layout.gutter.mobile}px`,
          pt: noTopBar ? `calc(${layout.safeAreaTop} + 24px)` : 4,
          pb: `calc(24px + ${layout.safeAreaBottom})`,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...rest}
    >
      {children}
    </Box>
  );
}

export function AuthHeading({ title, subtitle, align = 'start' }: { title: ReactNode; subtitle?: ReactNode; align?: 'start' | 'center' }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, textAlign: align === 'center' ? 'center' : 'left' }}>
      <Typography variant="h1" component="h1">
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="body1" sx={{ color: bs.text.secondary }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}
