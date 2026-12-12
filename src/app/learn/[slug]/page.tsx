import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ChevronRight, Clock, ShieldCheck } from 'lucide-react';
import { ALL_ARTICLES, getArticleBySlug } from '@/lib/articles';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { BASE_URL } from '@/lib/schema';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return ALL_ARTICLES.map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    return { title: 'Guide Not Found | Squeeze' };
  }

  const pageUrl = `${BASE_URL}/learn/${article.slug}`;

  return {
    title: `${article.seoTitle} | Squeeze Guides`,
    description: article.description,
    keywords: article.keywords,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: article.seoTitle,
      description: article.description,
      url: pageUrl,
      type: 'article',
      publishedTime: article.publishedAt,
      modifiedTime: article.modifiedAt,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const related = ALL_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto space-y-8">
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1.5 text-[12px] font-medium text-ink-muted"
          >
            <Link href="/" className="hover:text-ink transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-ink-subtle" />
            <Link href="/learn" className="hover:text-ink transition-colors">
              Study Guides
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-ink-subtle" />
            <span className="text-ink font-semibold truncate max-w-[260px] sm:max-w-md">
              {article.title}
            </span>
          </nav>

          {/* Article Surface */}
          <div className="studio-tray">
            <article className="studio-card p-6 sm:p-10 space-y-6">
              <header className="space-y-4 pb-6 border-b border-edge">
                <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-soft text-primary font-semibold">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-ink-subtle">
                    <Clock className="w-3.5 h-3.5" />
                    {article.readTime}
                  </span>
                  <span className="inline-flex items-center gap-1 text-accent font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Private browser tools
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-ink leading-tight">
                  {article.title}
                </h1>
                <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
                  {article.description}
                </p>
              </header>

              <div className="prose-squeeze">{article.content}</div>

              {/* Try It CTA */}
              <div className="pt-6 border-t border-edge flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <Link
                  href="/learn"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to all guides</span>
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-semibold transition-colors"
                >
                  <span>Try with your own files</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          </div>

          {/* Related Guides */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-ink tracking-tight px-1">
              More helpful guides
            </h2>
            <div className="grid sm:grid-cols-3 gap-3.5">
              {related.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/learn/${rel.slug}`}
                  className="studio-card p-4 hover:border-edge-strong transition-colors space-y-1.5 group"
                >
                  <p className="text-[11px] font-semibold text-primary">{rel.category}</p>
                  <p className="text-[13px] font-bold text-ink group-hover:text-primary transition-colors line-clamp-2">
                    {rel.title}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
