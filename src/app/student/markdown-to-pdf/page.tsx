import React from 'react';
import type { Metadata } from 'next';
import { NotesToPdfClient } from '@/components/student/NotesToPdfClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Markdown & Study Notes to PDF Free | Squeeze',
  description:
    'Turn clean Markdown notes and checklists into a crisp printable PDF study sheet directly inside your browser.',
  alternates: {
    canonical: `${BASE_URL}/student/markdown-to-pdf`,
  },
};

export default function NotesToPdfPage() {
  return <NotesToPdfClient />;
}
