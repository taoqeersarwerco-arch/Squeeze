import React from 'react';
import type { Metadata } from 'next';
import { PdfToImageClient } from '@/components/pdf/PdfToImageClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'PDF to Images (JPG, PNG, WebP) Free | Squeeze',
  description:
    'Save PDF pages as crisp PNG, JPG, or WebP pictures individually or in one ZIP archive—privately inside your browser.',
  alternates: {
    canonical: `${BASE_URL}/pdf/to-image`,
  },
};

export default function PdfToImagePage() {
  return <PdfToImageClient />;
}
