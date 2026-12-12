import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FORMATS, SEO_CONVERSION_PAIRS } from '@/lib/constants';
import { SupportedFormat } from '@/lib/types';
import { ImageConverterApp } from '@/components/ImageConverterApp';
import { ToolPageShell } from '@/components/workspace/ToolPageShell';
import { getSiblingTools } from '@/lib/tools-registry';
import { generateToolPageSchema, BASE_URL } from '@/lib/schema';

interface PageProps {
  params: Promise<{ pair: string }>;
}

export async function generateStaticParams() {
  return SEO_CONVERSION_PAIRS.map((pair) => ({
    pair: `${pair.from}-to-${pair.to}`,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { pair } = await params;
  const match = SEO_CONVERSION_PAIRS.find((p) => `${p.from}-to-${p.to}` === pair);

  if (!match) {
    return { title: 'Converter Not Found | Squeeze' };
  }

  const fromName = FORMATS[match.from as SupportedFormat].name;
  const toName = FORMATS[match.to as SupportedFormat].name;
  const pageUrl = `${BASE_URL}/convert/${pair}`;

  return {
    title: `${match.title} Free & Private | Squeeze`,
    description: `${match.desc} Runs right in your browser with zero uploads and no watermarks.`,
    keywords: [
      `${match.from} to ${match.to}`,
      `convert ${match.from} to ${match.to}`,
      `free ${fromName} to ${toName} converter`,
      `private image converter`,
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

export default async function ConvertPairPage({ params }: PageProps) {
  const { pair } = await params;
  const match = SEO_CONVERSION_PAIRS.find((p) => `${p.from}-to-${p.to}` === pair);

  if (!match) {
    notFound();
  }

  const fromFmt = FORMATS[match.from as SupportedFormat];
  const toFmt = FORMATS[match.to as SupportedFormat];
  const pageUrl = `${BASE_URL}/convert/${pair}`;
  const currentHref = `/convert/${pair}`;

  const siblings = getSiblingTools(currentHref, 6).map((t) => ({
    title: t.shortTitle,
    href: t.href,
  }));

  const faqs = [
    {
      question: `How does ${fromFmt.name} to ${toFmt.name} stay private?`,
      answer: `Everything happens directly inside your web browser on your laptop or phone. Your files never touch an external server.`,
    },
    {
      question: `Can I convert several ${fromFmt.name} files at once?`,
      answer: `Yes! Drop as many files as you need together and download them individually or in one clean ZIP folder.`,
    },
    {
      question: `What happens to clear backgrounds?`,
      answer: toFmt.supportsTransparency
        ? `${toFmt.name} keeps transparent backgrounds intact for logos, diagrams, and slides.`
        : `${toFmt.name} fills clear backgrounds with a solid color (white by default, adjustable in Options).`,
    },
    {
      question: `Does it remove hidden photo location info?`,
      answer: `Yes. Camera location and device details are removed automatically when your ${toFmt.name} file is saved.`,
    },
  ];

  const schemaGraph = generateToolPageSchema({
    name: `Convert ${fromFmt.name} to ${toFmt.name} — Squeeze`,
    description: match.desc,
    url: pageUrl,
    inputFormat: fromFmt.name,
    outputFormat: toFmt.name,
    breadcrumbs: [
      { name: 'Home', url: BASE_URL },
      { name: 'Image Tools', url: `${BASE_URL}/#tools` },
      { name: `${fromFmt.name} to ${toFmt.name}` },
    ],
    howToSteps: [
      {
        name: `Pick your ${fromFmt.name} files`,
        text: `Drop one or more ${fromFmt.name} images into the workspace or paste them with Ctrl+V.`,
      },
      {
        name: `Convert directly on your device`,
        text: `Squeeze converts each file cleanly into ${toFmt.name} inside your browser without uploading anything.`,
      },
      {
        name: `Download your ${toFmt.name} files`,
        text: `Save converted files one by one or click Save All as ZIP.`,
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
        initialSourceFormat={match.from as SupportedFormat}
        initialTargetFormat={match.to as SupportedFormat}
        pageTitle={`Convert ${fromFmt.name} to ${toFmt.name}`}
        pageSubtitle={`${match.desc} Stays 100% on your device with zero uploads.`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Image Tools', href: '/#tools' },
          { label: `${fromFmt.name} to ${toFmt.name}` },
        ]}
      >
        <ToolPageShell
          siblingTitle="Need another image swap?"
          siblings={siblings}
          quickSummaryTitle={`How ${fromFmt.name} to ${toFmt.name} works`}
          quickSummaryBody={`Turning ${fromFmt.name} into ${toFmt.name} swaps your picture into a format that works better for your slides, portals, or websites—right inside your browser. ${
            toFmt.supportsTransparency
              ? `Transparent areas stay completely clear.`
              : `Clear backgrounds are filled cleanly with a solid backdrop you can adjust in Options.`
          }`}
          specsHeading={`${fromFmt.name} to ${toFmt.name} at a glance`}
          specs={[
            { label: 'Input format', value: `${fromFmt.name} (.${fromFmt.ext})` },
            { label: 'Saved as', value: `${toFmt.name} (.${toFmt.ext})` },
            {
              label: 'Clear backgrounds',
              value: toFmt.supportsTransparency
                ? 'Kept clear (supports transparency)'
                : 'Filled with solid color (white by default)',
            },
            {
              label: 'Where it runs',
              value: 'On your device only · No server uploads',
              highlight: true,
            },
            { label: 'Hidden camera tags', value: 'Automatically removed for privacy' },
          ]}
          faqs={faqs}
        />
      </ImageConverterApp>
    </>
  );
}
