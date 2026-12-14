import React from 'react';
import type { Metadata } from 'next';
import { ImageToPromptClient } from '@/components/tools/ImageToPromptClient';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Image to Detailed Prompt (ChatGPT, Gemini, Midjourney) | Squeeze',
  description:
    'Read any reference image right in your browser to extract colors, lighting, framing, and style into a copy-ready detailed prompt for ChatGPT, Gemini, or Midjourney.',
  alternates: {
    canonical: `${BASE_URL}/tools/image-to-prompt`,
  },
};

export default function ImageToPromptPage() {
  return <ImageToPromptClient />;
}
