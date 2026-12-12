import { MetadataRoute } from 'next';
import { THEME_TOKENS } from '@/lib/theme';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Squeeze - In-Browser File & Studio Suite',
    short_name: 'Squeeze',
    description:
      'Private, zero-upload in-browser file conversion and perceptual compression engine.',
    start_url: '/',
    display: 'standalone',
    background_color: THEME_TOKENS.light.background,
    theme_color: THEME_TOKENS.light.primary,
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
