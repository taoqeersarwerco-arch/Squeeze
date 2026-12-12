import React from 'react';
import type { Metadata } from 'next';
import { ImageToPdfClient } from '@/components/pdf/ImageToPdfClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Images to PDF Free & Private | Squeeze',
  description:
    'Combine JPG, PNG, and WebP photos or homework scans into one clean A4 or Letter PDF right in your browser.',
  alternates: {
    canonical: `${BASE_URL}/tools/image-to-pdf`,
  },
};

export default function ImageToPdfPage() {
  return <ImageToPdfClient />;
}
