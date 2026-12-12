import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FORMATS, SEO_COMPRESS_FORMATS } from '@/lib/constants';
import { SupportedFormat } from '@/lib/types';
import { ImageConverterApp } from '@/components/ImageConverterApp';
import { ToolPageShell } from '@/components/workspace/ToolPageShell';
import { getSiblingTools } from '@/lib/tools-registry';
import { generateToolPageSchema, BASE_URL } from '@/lib/schema';

interface PageProps {
  params: Promise<{ format: string }>;
}

export async function generateStaticParams() {
  return SEO_COMPRESS_FORMATS.map((f) => ({
    format: f.format,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { format } = await params;
  const match = SEO_COMPRESS_FORMATS.find((f) => f.format === format);

  if (!match) {
    return { title: 'Compressor Not Found | Squeeze' };
  }

  const pageUrl = `${BASE_URL}/compress/${format}`;

  return {
    title: `${match.title} Free & Private | Squeeze`,
    description: `${match.desc} Runs right in your browser with zero uploads.`,
    keywords: [
      `shrink ${match.format}`,
      `compress ${match.format} online`,
      `reduce ${match.name} size`,
      `private image compressor`,
    ],
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: `${match.title} | Squeeze`,
      description: match.desc,
      url: pageUrl,
      type: 'website',
    },
  };
}

export default async function CompressFormatPage({ params }: PageProps) {
  const { format } = await params;
  const match = SEO_COMPRESS_FORMATS.find((f) => f.format === format);

  if (!match) {
    notFound();
  }

  const fmtMeta = FORMATS[match.format as SupportedFormat];
  const pageUrl = `${BASE_URL}/compress/${format}`;
  const currentHref = `/compress/${format}`;

  const siblings = getSiblingTools(currentHref, 6).map((t) => ({
    title: t.shortTitle,
    href: t.href,
  }));

  const faqs = [
    {
      question: `How much smaller do ${fmtMeta.name} files get?`,
      answer: `Most photos and screenshots shrink by 40% to 80% while keeping text, charts, and faces crisp enough for forms and slides.`,
    },
    {
      question: `Do my ${fmtMeta.name} photos get uploaded anywhere?`,
      answer: `No. Every file is shrunk directly inside your browser so private photos never leave your device.`,
    },
    {
      question: `Can I shrink more than one file at a time?`,
      answer: `Yes! Drag in multiple ${fmtMeta.name} files together and save them all at once inside a single ZIP file.`,
    },
    {
      question: `Can I also make oversized dimensions smaller?`,
      answer: `Yes—open Options to cap big camera dimensions (like resizing 4000px photos down to 1280px or 800px).`,
    },
  ];

  const schemaGraph = generateToolPageSchema({
    name: `Shrink ${fmtMeta.name} Images — Squeeze`,
    description: match.desc,
    url: pageUrl,
    inputFormat: fmtMeta.name,
    outputFormat: fmtMeta.name,
    breadcrumbs: [
      { name: 'Home', url: BASE_URL },
      { name: 'Image Tools', url: `${BASE_URL}/#tools` },
      { name: `Shrink ${fmtMeta.name}` },
    ],
    howToSteps: [
      {
        name: `Drop your ${fmtMeta.name} images`,
        text: `Select or drop heavy ${fmtMeta.name} files into Squeeze.`,
      },
      {
        name: `Automatic quality check`,
        text: `Squeeze shrinks file weight cleanly while keeping pictures sharp on screen.`,
      },
      {
        name: `Save smaller files`,
        text: `Download each shrunk ${fmtMeta.name} file or grab everything in a ZIP.`,
      },
    ],
    faqs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaGraph) }}
      />
      <ImageConverterApp
        initialTargetFormat={match.format as SupportedFormat}
        pageTitle={`Shrink ${fmtMeta.name} Images`}
        pageSubtitle={`${match.desc} Runs 100% on your device with zero uploads.`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Image Tools', href: '/#tools' },
          { label: `Shrink ${fmtMeta.name}` },
        ]}
      >
        <ToolPageShell
          siblingTitle="Try another tool"
          siblings={siblings}
          quickSummaryTitle={`Shrinking ${fmtMeta.name} without making it blurry`}
          quickSummaryBody={`Camera photos and screenshots often carry hidden size weight that pushes files over portal limits. Squeeze trims ${fmtMeta.name} size down cleanly inside your browser and checks visual sharpness automatically so your assignments still look crisp.`}
          specsHeading={`Shrink ${fmtMeta.name} at a glance`}
          specs={[
            { label: 'Works best for', value: `${fmtMeta.name} (.${fmtMeta.ext}) files` },
            {
              label: 'Typical size saved',
              value: '40% to 80% lighter depending on original image',
              highlight: true,
            },
            {
              label: 'Clear backgrounds',
              value: fmtMeta.supportsTransparency
                ? 'Preserved transparently'
                : 'Solid backdrop preserved',
            },
            { label: 'Where it runs', value: 'On your device only · No server uploads' },
            { label: 'Hidden camera tags', value: 'Automatically stripped for safety' },
          ]}
          faqs={faqs}
        />
      </ImageConverterApp>
    </>
  );
}
