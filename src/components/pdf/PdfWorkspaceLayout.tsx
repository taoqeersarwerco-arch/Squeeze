'use client';

import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import {
  ToolPageShell,
  type SpecRow,
  type ToolFaqItem,
} from '@/components/workspace/ToolPageShell';

const LIVE_PDF_SIBLINGS = [
  { title: 'Compress PDF', href: '/pdf/compress' },
  { title: 'Merge PDFs', href: '/pdf/merge' },
  { title: 'Split PDF', href: '/pdf/split' },
  { title: 'Reorder & Rotate', href: '/pdf/organize' },
  { title: 'Edit & Sign PDF', href: '/pdf/edit' },
  { title: 'PDF to Images', href: '/pdf/to-image' },
  { title: 'Images to PDF', href: '/tools/image-to-pdf' },
];

interface PdfWorkspaceLayoutProps {
  currentPath: string;
  badgeText?: string;
  title: string;
  subtitle: string;
  quickSummaryTitle: string;
  quickSummaryBody: string;
  specsHeading: string;
  specs: SpecRow[];
  faqs: ToolFaqItem[];
  children: React.ReactNode;
}

export function PdfWorkspaceLayout({
  currentPath,
  badgeText = 'PDF Tools',
  title,
  subtitle,
  quickSummaryTitle,
  quickSummaryBody,
  specsHeading,
  specs,
  faqs,
  children,
}: PdfWorkspaceLayoutProps) {
  const siblings = LIVE_PDF_SIBLINGS.filter((s) => s.href !== currentPath);

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1">
        <ToolPageShell
          currentPath={currentPath}
          category="pdf"
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'PDF Tools', href: '/#tools' },
            { label: title },
          ]}
          siblingTitle="Other PDF tools"
          siblings={siblings}
          quickSummaryTitle={quickSummaryTitle}
          quickSummaryBody={quickSummaryBody}
          specsHeading={specsHeading}
          specs={specs}
          faqs={faqs}
        >
          <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 pb-8 space-y-6">
            <header className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-primary">
                <span className="w-4 h-px bg-primary" />
                <span>{badgeText}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                {title}
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-muted leading-relaxed">
                {subtitle}
              </p>
            </header>

            {children}
          </div>
        </ToolPageShell>
      </main>

      <Footer />
    </div>
  );
}
