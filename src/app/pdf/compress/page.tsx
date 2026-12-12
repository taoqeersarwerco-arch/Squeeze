import React from 'react';
import type { Metadata } from 'next';
import { CompressPdfClient } from '@/components/pdf/CompressPdfClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Compress PDF Free & Private | Squeeze',
  description:
    'Shrink bulky PDFs to fit under 200 KB, 500 KB, or 1 MB upload limits right inside your browser with zero file uploads.',
  alternates: {
    canonical: `${BASE_URL}/pdf/compress`,
  },
};

export default function CompressPdfPage() {
  return <CompressPdfClient />;
}
