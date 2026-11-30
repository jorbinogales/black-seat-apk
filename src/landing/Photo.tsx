import Box, { type BoxProps } from '@mui/material/Box';
import { useLocale } from '../i18n/locale';
import type { SitePhoto } from './photos';

export interface PhotoProps extends Omit<BoxProps, 'children'> {
  photo: SitePhoto;
  /** `sizes` attribute: how wide the image is drawn, so the browser picks 480 or 768. */
  sizes: string;
  /** Above-the-fold image: eager + high fetch priority. Everything else is lazy. */
  priority?: boolean;
  /** Base path of the image folder. */
  base?: string;
}

/**
 * Responsive photo: WebP with JPEG fallback, 480/768 w, intrinsic 3:4 size to avoid layout shift,
 * lazy by default and async decoding. Fills its box with object-fit: cover.
 */
export function Photo({ photo, sizes, priority = false, base = './img', sx, ...rest }: PhotoProps) {
  const locale = useLocale();
  const set = (ext: string) => `${base}/${photo.file}-480.${ext} 480w, ${base}/${photo.file}-768.${ext} 768w`;
  return (
    <Box component="picture" {...rest} sx={[{ display: 'block', overflow: 'hidden' }, ...(Array.isArray(sx) ? sx : [sx])]}>
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <Box
        component="img"
        src={`${base}/${photo.file}-768.jpg`}
        srcSet={set('jpg')}
        sizes={sizes}
        width={768}
        height={1024}
        alt={photo.alt[locale]}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        {...(priority ? { fetchPriority: 'high' } : {})}
        sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: photo.focus ?? '50% 50%' }}
      />
    </Box>
  );
}
