import React from 'react';
import type { Metadata } from 'next';
import { ScanNotesClient } from '@/components/student/ScanNotesClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Clean Note Scans to PDF Free | Squeeze',
  description:
    'Brighten phone photos of whiteboards and handwritten notebooks cleanly and save them as one crisp A4 PDF—without server uploads.',
  alternates: {
    canonical: `${BASE_URL}/student/scan-notes`,
  },
};

export default function ScanNotesPage() {
  return <ScanNotesClient />;
}
