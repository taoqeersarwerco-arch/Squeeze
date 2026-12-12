import React from 'react';
import type { Metadata } from 'next';
import { MergePdfClient } from '@/components/pdf/MergePdfClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Merge PDFs & Photos Free | Squeeze',
  description:
    'Combine multiple PDF documents and photos into one clean PDF right in your browser—no uploads and no watermarks.',
  alternates: {
    canonical: `${BASE_URL}/pdf/merge`,
  },
};

export default function MergePdfPage() {
  return <MergePdfClient />;
}
