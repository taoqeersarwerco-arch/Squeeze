import React from 'react';
import type { Metadata } from 'next';
import { PortalSqueezerClient } from '@/components/student/PortalSqueezerClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Exam & Form Squeezer (< 20 KB / < 50 KB / < 500 KB) | Squeeze',
  description:
    'One-click portal presets for passport photos, signatures, and strict exam PDF size caps—privately inside your browser.',
  alternates: {
    canonical: `${BASE_URL}/student/portal-squeezer`,
  },
};

export default function PortalSqueezerPage() {
  return <PortalSqueezerClient />;
}
