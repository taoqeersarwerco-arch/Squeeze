import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  PORTAL_PRESETS,
  PORTAL_VERIFICATION_NOTICE,
  findPortalPreset,
} from '@/lib/student/portal-presets';
import { PortalSqueezerClient } from '@/components/student/PortalSqueezerClient';
import { BASE_URL, generateToolPageSchema } from '@/lib/schema';

export function generateStaticParams() {
  return PORTAL_PRESETS.map((preset) => ({
    portal: preset.portalSlug,
    requirement: preset.requirementSlug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ portal: string; requirement: string }>;
}): Promise<Metadata> {
  const { portal, requirement } = await params;
  const preset = findPortalPreset(portal, requirement);
  if (!preset) return {};

  const maxKb = Math.round(preset.maxBytes / 1024);
  const title = `${preset.label} (${maxKb} KB ${preset.format.toUpperCase()}) | Squeeze`;
  const description = `Prepare your ${preset.label} under ${maxKb} KB (${preset.format.toUpperCase()}) 100% locally in your browser with zero uploads. ${PORTAL_VERIFICATION_NOTICE}`;
  const path = `/exam/${preset.portalSlug}/${preset.requirementSlug}`;

  return {
    title,
    description,
    alternates: { canonical: `${BASE_URL}${path}` },
    openGraph: {
      title,
      description,
      url: `${BASE_URL}${path}`,
      type: 'website',
    },
  };
}

export default async function ExamPortalPresetPage({
  params,
}: {
  params: Promise<{ portal: string; requirement: string }>;
}) {
  const { portal, requirement } = await params;
  const preset = findPortalPreset(portal, requirement);
  if (!preset) notFound();

  const maxKb = Math.round(preset.maxBytes / 1024);
  const url = `${BASE_URL}/exam/${preset.portalSlug}/${preset.requirementSlug}`;
  const jsonLd = generateToolPageSchema({
    name: `${preset.label} (${maxKb} KB ${preset.format.toUpperCase()})`,
    description: preset.notes || `${preset.portalName} file preparation`,
    url,
    inputFormat: 'JPG / PNG / HEIC / PDF',
    outputFormat: preset.format.toUpperCase(),
    breadcrumbs: [
      { name: 'Home', url: BASE_URL },
      { name: 'Exam & Portal Tools', url: `${BASE_URL}/student/portal-squeezer` },
      { name: preset.label },
    ],
    howToSteps: [
      {
        name: 'Select or drop your file',
        text: `Drop your ${preset.category} file into Squeeze. iPhone HEIC photos are decoded locally on your device.`,
      },
      {
        name: 'Apply official target limits',
        text: `Squeeze pre-applies ${preset.portalName} targets (${maxKb} KB ${preset.format.toUpperCase()}${preset.dimensions ? `, ${preset.dimensions.w}×${preset.dimensions.h} px` : ''}).`,
      },
      {
        name: 'Save clean copy without uploading',
        text: 'Download your ready-to-upload file with GPS camera metadata removed.',
      },
    ],
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PortalSqueezerClient initialPreset={preset} />
    </>
  );
}
