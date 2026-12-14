import React from 'react';
import type { Metadata } from 'next';
import { ZipToolClient } from '@/components/student/ZipToolClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Zip Folder Maker & Inspector Free | Squeeze',
  description:
    'Bundle multiple files into one clean ZIP download or open and extract individual files from any ZIP archive in your browser.',
  alternates: {
    canonical: `${BASE_URL}/tools/zip`,
  },
};

export default function ZipToolPage() {
  return <ZipToolClient />;
}
