import React from 'react';
import type { Metadata } from 'next';
import { SlidesHandoutClient } from '@/components/student/SlidesHandoutClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Slide Handout Maker (2-Up, 4-Up, 6-Up PDF) | Squeeze',
  description:
    'Combine 2, 4, or 6 lecture slides onto each printable A4 page—with optional lined margins for taking notes.',
  alternates: {
    canonical: `${BASE_URL}/student/slides-handout`,
  },
};

export default function SlidesHandoutPage() {
  return <SlidesHandoutClient />;
}
