import React from 'react';
import type { Metadata } from 'next';
import { EditPdfClient } from '@/components/pdf/EditPdfClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Edit & Sign PDF Free & Private | Squeeze',
  description:
    'Add typed answers, highlight key lines, cover mistakes with whiteout, draw, or sign any PDF right inside your browser.',
  alternates: {
    canonical: `${BASE_URL}/pdf/edit`,
  },
};

export default function EditPdfPage() {
  return <EditPdfClient />;
}
