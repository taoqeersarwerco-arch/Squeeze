'use client';

import React from 'react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import {
  ToolPageShell,
  type SpecRow,
  type ToolFaqItem,
} from '@/components/workspace/ToolPageShell';

const STUDENT_SIBLINGS = [
  { title: 'Exam & Form Squeezer', href: '/student/portal-squeezer' },
  { title: 'Slide Handout Maker', href: '/student/slides-handout' },
  { title: 'Clean Note Scans', href: '/student/scan-notes' },
  { title: 'Notes to PDF', href: '/student/markdown-to-pdf' },
  { title: 'Zip Folder Maker', href: '/tools/zip' },
  { title: 'Copy Text from Photo', href: '/student/ocr' },
];

interface StudentToolLayoutProps {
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

export function StudentToolLayout({
  currentPath,
  badgeText = 'Exam & Portal Tools',
  title,
  subtitle,
  quickSummaryTitle,
  quickSummaryBody,
  specsHeading,
  specs,
  faqs,
  children,
}: StudentToolLayoutProps) {
  const siblings = STUDENT_SIBLINGS.filter((s) => s.href !== currentPath);

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <div className="print:hidden">
        <Navbar />
      </div>

      <main className="relative z-10 flex-1">
        <div className="print:hidden">
          <ToolPageShell
            currentPath={currentPath}
            category="student"
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'Exam & Portal Tools', href: '/#tools' },
              { label: title },
            ]}
            siblingTitle="Next step"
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
        </div>

        {/* Dedicated Print-Only Render Slot when Notes to PDF prints cleanly */}
        <div className="hidden print:block">{children}</div>
      </main>

      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  );
}
