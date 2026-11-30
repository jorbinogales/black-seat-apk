import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useLocale } from '../i18n/locale';
import { bs } from '../theme/theme';
import { layout, radius } from '../theme/tokens';
import { Photo } from './Photo';
import type { SitePhoto } from './photos';

/**
 * Photo row: native scroll-snap carousel on phones (one and a bit cards visible, so it reads as
 * scrollable), a static grid from 900 px. Every image is lazy and sized for the column it fills.
 */
export function Gallery({ items, label, columns }: { items: SitePhoto[]; label: string; columns: 3 | 4 }) {
  const locale = useLocale();
  const vw = Math.round(100 / columns);
  return (
    <Box
      component="ul"
      aria-labelledby={label}
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'grid',
        gap: { xs: 3, md: 4 },
        gridAutoFlow: { xs: 'column', md: 'row' },
        gridAutoColumns: { xs: '72%', sm: '42%' },
        gridTemplateColumns: { md: `repeat(${columns}, minmax(0,1fr))` },
        overflowX: { xs: 'auto', md: 'visible' },
        scrollSnapType: { xs: 'x mandatory', md: 'none' },
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': { display: 'none' },
        mx: { xs: `-${layout.gutter.mobile}px`, sm: `-${layout.gutter.tablet}px`, md: 0 },
        px: { xs: `${layout.gutter.mobile}px`, sm: `${layout.gutter.tablet}px`, md: 0 },
        scrollPaddingInline: { xs: `${layout.gutter.mobile}px`, sm: `${layout.gutter.tablet}px` },
      }}
    >
      {items.map((g) => (
        <Box component="li" key={g.file} sx={{ scrollSnapAlign: 'start', minWidth: 0 }}>
          <Box component="figure" sx={{ m: 0 }}>
            <Photo photo={g} sizes={`(min-width: 900px) ${vw}vw, (min-width: 600px) 42vw, 72vw`} sx={{ aspectRatio: '3 / 4', borderRadius: `${radius.lg}px`, backgroundColor: bs.surface.subtle }} />
            <Typography component="figcaption" variant="body2" sx={{ mt: 2, color: bs.text.secondary }}>
              {g.caption[locale]}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
