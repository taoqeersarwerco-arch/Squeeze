import { MetadataRoute } from 'next';
import { THEME_TOKENS } from '@/lib/theme';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Squeeze - On-Device File & Student Studio',
    short_name: 'Squeeze',
    description:
      'Private, zero-upload in-browser file conversion and perceptual compression studio.',
    start_url: '/',
    display: 'standalone',
    background_color: THEME_TOKENS.dark.background,
    theme_color: THEME_TOKENS.dark.primary,
    icons: [
      {
        src: '/icon',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
