import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { ALL_ARTICLES } from '@/lib/articles';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { LearnCatalog, type SimpleArticleCard } from '@/components/learn/LearnCatalog';
import { BASE_URL } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Study & File Guides | Squeeze',
  description:
    'Plain-English guides to choosing JPG, PNG, or WebP, fixing school upload errors, and keeping files private on your device.',
  alternates: {
    canonical: `${BASE_URL}/learn`,
  },
};

function mapCategoryDisplay(rawCategory: string): {
  label: string;
  group: SimpleArticleCard['displayGroup'];
} {
  switch (rawCategory) {
    case 'Format Fundamentals':
      return { label: 'Format Basics', group: 'basics' };
    case 'Platform Requirements':
      return { label: 'Fix Upload Errors', group: 'uploads' };
    case 'Privacy & Architecture':
      return { label: 'Device Privacy', group: 'privacy' };
    default:
      return { label: 'Shrink Files Cleanly', group: 'shrinking' };
  }
}

export default function LearnHubPage() {
  const simplifiedArticles: SimpleArticleCard[] = ALL_ARTICLES.map((a) => {
    const mapped = mapCategoryDisplay(a.category);
    return {
      slug: a.slug,
      title: a.title,
      description: a.description,
      category: mapped.label,
      displayGroup: mapped.group,
      readTime: a.readTime,
    };
  });

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-10">
          {/* Plain-English Hero */}
          <header className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft border border-primary-border text-primary text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Helpful File Guides</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink">
              Simple guides for cleaner, smaller files
            </h1>
            <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
              Quick answers when an assignment portal rejects your upload, a photo looks blurry, or you aren&apos;t sure whether to save as JPG, PNG, or WebP.
            </p>
          </header>

          {/* Quick Overview Tray */}
          <div className="studio-tray">
            <div className="studio-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-accent">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Quick Rule of Thumb</span>
                </div>
                <p className="text-[14px] text-ink-muted leading-relaxed max-w-2xl">
                  Use <strong className="text-ink">JPG</strong> for camera photos &amp; exam portals, <strong className="text-ink">PNG</strong> for screenshots &amp; clear backgrounds, and <strong className="text-ink">WebP</strong> when you need the smallest possible file size.
                </p>
              </div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold whitespace-nowrap active:scale-[0.98] transition-colors shrink-0"
              >
                <span>Open File Tools</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Filterable Categorized Guide Grid */}
          <LearnCatalog articles={simplifiedArticles} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
