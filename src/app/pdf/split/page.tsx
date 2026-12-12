import React from 'react';
import type { Metadata } from 'next';
import { SplitPdfClient } from '@/components/pdf/SplitPdfClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Split PDF & Extract Pages Free | Squeeze',
  description:
    'Extract selected pages, type custom page ranges, or split long PDFs every N pages—privately in your browser.',
  alternates: {
    canonical: `${BASE_URL}/pdf/split`,
  },
};

export default function SplitPdfPage() {
  return <SplitPdfClient />;
}
