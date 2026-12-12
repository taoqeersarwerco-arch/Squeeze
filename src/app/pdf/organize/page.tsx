import React from 'react';
import type { Metadata } from 'next';
import { OrganizePdfClient } from '@/components/pdf/OrganizePdfClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Reorder & Rotate PDF Pages Free | Squeeze',
  description:
    'Fix sideways scans, delete blank pages, duplicate sheets, and reorder PDF pages privately in your browser.',
  alternates: {
    canonical: `${BASE_URL}/pdf/organize`,
  },
};

export default function OrganizePdfPage() {
  return <OrganizePdfClient />;
}
