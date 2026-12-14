import React from 'react';
import type { Metadata } from 'next';
import { OcrClient } from '@/components/student/OcrClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Copy Text from Photo (OCR) Free & Private | Squeeze',
  description:
    'Extract copyable text from screenshots, textbook photos, and scanned pages privately inside your browser.',
  alternates: {
    canonical: `${BASE_URL}/student/ocr`,
  },
};

export default function OcrPage() {
  return <OcrClient />;
}
