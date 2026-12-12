'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock, Search } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';

export interface SimpleArticleCard {
  slug: string;
  title: string;
  description: string;
  category: string;
  displayGroup: 'basics' | 'uploads' | 'shrinking' | 'privacy';
  readTime: string;
}

const GROUPS = [
  { id: 'all', label: 'All Guides' },
  { id: 'basics', label: 'Format Basics' },
  { id: 'uploads', label: 'Fix Upload Errors' },
  { id: 'shrinking', label: 'Shrink Files Cleanly' },
  { id: 'privacy', label: 'Device Privacy' },
] as const;

export function LearnCatalog({ articles }: { articles: SimpleArticleCard[] }) {
  const [group, setGroup] = useState<'all' | 'basics' | 'uploads' | 'shrinking' | 'privacy'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      const matchesGroup = group === 'all' || a.displayGroup === group;
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [articles, group, query]);

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="overflow-x-auto pb-1">
          <AnimatedTabs
            ariaLabel="Filter guide topics"
            value={group}
            onChange={(id) => setGroup(id as typeof group)}
            size="sm"
            items={GROUPS.map((g) => ({
              id: g.id,
              label: g.label,
            }))}
          />
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides..."
            aria-label="Search guides"
            className="w-full h-10 pl-9 pr-3.5 rounded-full studio-card text-[13px] text-ink placeholder:text-ink-subtle focus:outline-none focus:border-primary/60"
          />
        </div>
      </div>

      {/* Article Cards */}
      <div key={`${group}-${query.trim()}`} className="tab-panel-enter">
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((article) => (
              <Link
                key={article.slug}
                href={`/learn/${article.slug}`}
                className="group studio-card p-5 flex flex-col justify-between gap-4 hover:border-edge-strong active:scale-[0.99] transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="text-primary">{article.category}</span>
                    <span className="inline-flex items-center gap-1 text-ink-subtle font-normal">
                      <Clock className="w-3 h-3" />
                      {article.readTime}
                    </span>
                  </div>
                  <h2 className="text-[15px] font-bold text-ink tracking-tight group-hover:text-primary transition-colors leading-snug">
                    {article.title}
                  </h2>
                  <p className="text-[13px] text-ink-muted line-clamp-2 leading-relaxed">
                    {article.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-[12px] font-semibold text-primary pt-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read guide</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="studio-card p-8 text-center text-[13px] text-ink-muted">
            No guide matched &ldquo;{query.trim()}&rdquo;. Try{' '}
            <span className="text-ink font-medium">png</span>,{' '}
            <span className="text-ink font-medium">webp</span>, or{' '}
            <span className="text-ink font-medium">privacy</span>.
          </div>
        )}
      </div>
    </div>
  );
}
