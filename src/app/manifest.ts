import { MetadataRoute } from 'next';
import { THEME_TOKENS } from '@/lib/theme';

export default function manifest(): MetadataRoute.Manifest & {
  share_target?: {
    action: string;
    method: string;
    enctype: string;
    params: {
      files: { name: string; accept: string[] }[];
    };
  };
} {
  return {
    name: 'Squeeze - On-Device Exam & File Studio',
    short_name: 'Squeeze',
    description:
      'Private, zero-upload in-browser exam photo squeezer, PDF toolkit, and image converter.',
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
        purpose: 'maskable',
      },
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
    share_target: {
      action: '/student/portal-squeezer',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: {
        files: [
          {
            name: 'media',
            accept: ['image/*', 'application/pdf'],
          },
        ],
      },
    },
  };
}
