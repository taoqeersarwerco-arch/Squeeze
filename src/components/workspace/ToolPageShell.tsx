'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUp, ChevronRight, Sparkles } from 'lucide-react';
import { useMotionPhysics } from '@/components/motion/SmoothScrollProvider';
import {
  getNextStepSuggestions,
  type ToolCategoryId,
} from '@/lib/tools-registry';
import { BASE_URL, generateBreadcrumbSchema } from '@/lib/schema';
import { ToolErrorBoundary } from './ToolErrorBoundary';
import { ToolFeedbackWidget } from '../feedback/ToolFeedbackWidget';

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}

export interface SiblingToolLink {
  title: string;
  href: string;
}

export interface SpecRow {
  label: string;
  value: string;
  highlight?: boolean;
}

export interface ToolFaqItem {
  question: string;
  answer: string;
}

interface ToolPageShellProps {
  currentPath?: string;
  category?: ToolCategoryId;
  breadcrumbs?: BreadcrumbSegment[];
  siblingTitle?: string;
  siblings: SiblingToolLink[];
  quickSummaryTitle: string;
  quickSummaryBody: string;
  specsHeading: string;
  specs: SpecRow[];
  faqs: ToolFaqItem[];
  children?: React.ReactNode;
}

export function ToolPageShell({
  currentPath,
  category,
  breadcrumbs,
  siblingTitle = 'Next step',
  siblings,
  quickSummaryTitle,
  quickSummaryBody,
  specsHeading,
  specs,
  faqs,
  children,
}: ToolPageShellProps) {
  const motion = useMotionPhysics();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 480);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleBackToTop = () => {
    if (motion) {
      motion.scrollToTop();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nextSteps = getNextStepSuggestions(currentPath, siblings);
  const breadcrumbJsonLd =
    breadcrumbs && breadcrumbs.length > 0
      ? generateBreadcrumbSchema(
          breadcrumbs.map((b) => ({
            name: b.label,
            url: b.href ? `${BASE_URL}${b.href}` : undefined,
          }))
        )
      : null;

  return (
    <div className="flex flex-col">
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}

      {/* Clean Hierarchy Breadcrumb */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-24 pb-2">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1.5 text-[12px] font-medium text-ink-muted"
          >
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={`${crumb.label}-${idx}`}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-ink-subtle shrink-0" />}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="hover:text-ink transition-colors whitespace-nowrap"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-ink font-semibold whitespace-nowrap">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        </div>
      )}

      {/* Main Interactive Tool Area wrapped in per-route ErrorBoundary */}
      <ToolErrorBoundary toolName={currentPath || category || 'tool'}>
        {children}
      </ToolErrorBoundary>

      {/* Contextual Next-Step Rail + Plain-English Guide Details */}
      <div className="section-band-soft py-8 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Contextual Next-Step Rail */}
          {nextSteps.length > 0 && (
            <section aria-label={siblingTitle} className="studio-tray">
              <div className="studio-card p-5 space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-primary">
                  {siblingTitle}
                </span>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {nextSteps.map((step) => (
                    <Link
                      key={step.href}
                      href={step.href}
                      className="studio-tile p-3.5 flex items-center justify-between gap-2 hover:border-primary/60 hover:bg-surface-strong transition-colors group"
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold text-ink group-hover:text-primary truncate">
                          {step.title}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate">{step.hint}</p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-ink-subtle group-hover:text-primary shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Quick Plain-English Summary */}
          <section className="studio-tray">
            <div className="studio-card p-6 sm:p-7">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-primary mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Quick Summary</span>
              </div>
              <h2 className="text-xl font-bold text-ink tracking-tight mb-2">
                {quickSummaryTitle}
              </h2>
              <p className="text-[15px] text-ink-muted leading-relaxed">
                {quickSummaryBody}
              </p>
            </div>
          </section>

          {/* Format Details at a Glance */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-ink tracking-tight px-1">
              {specsHeading}
            </h2>
            <div className="studio-card overflow-hidden">
              <dl className="divide-y divide-edge text-[14px]">
                {specs.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-5 py-3.5 items-center"
                  >
                    <dt className="font-semibold text-ink">{row.label}</dt>
                    <dd
                      className={`sm:col-span-2 ${
                        row.highlight ? 'text-accent font-medium' : 'text-ink-muted'
                      }`}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* Compact Student FAQ */}
          {faqs.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-ink tracking-tight px-1">
                Common questions
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {faqs.map((faq) => (
                  <div key={faq.question} className="studio-card p-5 space-y-1.5">
                    <h3 className="text-[14px] font-bold text-ink">{faq.question}</h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <ToolFeedbackWidget toolId={currentPath || category || 'tool'} />
        </div>
      </div>

      {/* Floating Back-to-Top Pill */}
      <div
        className={`fixed bottom-5 right-5 z-40 transition-all duration-200 ${
          showTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={handleBackToTop}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full studio-card bg-surface-strong/95 backdrop-blur-md text-[12px] font-semibold text-ink hover:text-primary active:scale-[0.97] shadow-lg"
          aria-label="Back to tool"
        >
          <ArrowUp className="w-3.5 h-3.5 text-primary" />
          <span>Top</span>
        </button>
      </div>
    </div>
  );
}
