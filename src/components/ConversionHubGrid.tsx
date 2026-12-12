'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SEO_CONVERSION_PAIRS, SEO_COMPRESS_FORMATS } from '@/lib/constants';
import { SupportedFormat } from '@/lib/types';
import { ArrowRight, Check, Zap, Layers } from 'lucide-react';

interface ConversionHubGridProps {
  currentTargetFormat?: SupportedFormat;
  onSelectFormat?: (targetFormat: SupportedFormat) => void;
}

export function ConversionHubGrid({
  currentTargetFormat,
  onSelectFormat,
}: ConversionHubGridProps) {
  const [tab, setTab] = useState<'convert' | 'compress'>('convert');

  const handleChoose = (targetFormat: SupportedFormat) => {
    if (onSelectFormat) {
      onSelectFormat(targetFormat);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section className="pt-8 pb-4 space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-edge pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
            All Conversion &amp; Compression Tools
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-ink-muted">
            Choose an option below to immediately configure the studio or open its dedicated route.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center rounded-xl border border-edge bg-surface-subtle p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('convert')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === 'convert'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Convert ({SEO_CONVERSION_PAIRS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('compress')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === 'compress'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Compress ({SEO_COMPRESS_FORMATS.length})</span>
          </button>
        </div>
      </div>

      {/* Grid Content */}
      {tab === 'convert' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SEO_CONVERSION_PAIRS.map((pair) => {
            const isCurrent = currentTargetFormat === pair.to;

            return (
              <div
                key={`${pair.from}-${pair.to}`}
                onPointerMove={handleCardPointerMove}
                className={`spotlight-card group relative flex flex-col justify-between p-4 rounded-xl border backdrop-blur-xl transition-all duration-200 ${
                  isCurrent
                    ? 'border-primary-border bg-primary-soft'
                    : 'border-edge bg-[var(--glass-surface)] hover:border-edge-strong hover:bg-surface-hover'
                }`}
                style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow)' }}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5 font-mono text-xs">
                      <span className="rounded-md border border-edge bg-surface-raised px-2 py-0.5 font-semibold uppercase text-ink-muted">
                        {pair.from}
                      </span>
                      <span className="text-ink-subtle font-bold">&rarr;</span>
                      <span className="rounded-md border border-primary-border bg-primary-soft px-2 py-0.5 font-bold uppercase text-primary">
                        {pair.to}
                      </span>
                    </div>

                    {isCurrent && (
                      <span className="flex items-center gap-1 text-[11px] font-medium text-primary bg-primary-soft border border-primary-border px-2 py-0.5 rounded-full">
                        <Check className="h-3 w-3" /> Selected
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-ink mb-1">{pair.title}</h3>
                  <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed mb-4">
                    {pair.desc}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-edge">
                  <button
                    type="button"
                    onClick={() => handleChoose(pair.to as SupportedFormat)}
                    className="flex-1 rounded-lg bg-surface-raised hover:bg-primary text-ink hover:text-primary-foreground border border-edge hover:border-primary px-3 py-1.5 text-xs font-semibold transition cursor-pointer text-center"
                  >
                    Set to {pair.to.toUpperCase()}
                  </button>
                  <Link
                    href={`/convert/${pair.from}-to-${pair.to}`}
                    className="flex items-center justify-center h-8 w-8 rounded-lg border border-edge bg-surface-subtle text-ink-muted hover:text-ink hover:bg-surface-hover transition"
                    title={`Open ${pair.title} page`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {SEO_COMPRESS_FORMATS.map((cf) => {
            const isCurrent = currentTargetFormat === cf.format;

            return (
              <div
                key={cf.format}
                onPointerMove={handleCardPointerMove}
                className={`spotlight-card group relative flex flex-col justify-between p-5 rounded-xl border backdrop-blur-xl transition-all duration-200 ${
                  isCurrent
                    ? 'border-primary-border bg-primary-soft'
                    : 'border-edge bg-[var(--glass-surface)] hover:border-edge-strong hover:bg-surface-hover'
                }`}
                style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow)' }}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="rounded-md border border-primary-border bg-primary-soft px-2.5 py-0.5 font-mono text-xs font-bold uppercase text-primary">
                      {cf.format}
                    </span>
                    {isCurrent && (
                      <span className="flex items-center gap-1 text-[11px] font-medium text-primary bg-primary-soft border border-primary-border px-2 py-0.5 rounded-full">
                        <Check className="h-3 w-3" /> Selected
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-ink mb-1.5">{cf.title}</h3>
                  <p className="text-xs text-ink-muted leading-relaxed mb-4">{cf.desc}</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-edge">
                  <button
                    type="button"
                    onClick={() => handleChoose(cf.format as SupportedFormat)}
                    className="flex-1 rounded-lg bg-surface-raised hover:bg-primary text-ink hover:text-primary-foreground border border-edge hover:border-primary px-3 py-1.5 text-xs font-semibold transition cursor-pointer text-center"
                  >
                    Compress {cf.name}
                  </button>
                  <Link
                    href={`/compress/${cf.format}`}
                    className="flex items-center justify-center h-8 w-8 rounded-lg border border-edge bg-surface-subtle text-ink-muted hover:text-ink hover:bg-surface-hover transition"
                    title={`Open ${cf.title} page`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Featured Educational Guides Bar */}
      <div
        className="rounded-xl border border-edge bg-[var(--glass-surface)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 backdrop-blur-xl"
        style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow)' }}
      >
        <div className="space-y-0.5">
          <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-ink-subtle">
            Image Engineering Knowledge Base
          </p>
          <p className="text-xs text-ink-muted">
            Learn format anatomies, Deflate &amp; DCT math, and platform upload rules in our in-depth guides.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/learn/what-is-webp"
            className="rounded-lg border border-edge bg-surface-raised px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink hover:border-edge-strong transition"
          >
            What is WebP?
          </Link>
          <Link
            href="/learn/what-is-png"
            className="rounded-lg border border-edge bg-surface-raised px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink hover:border-edge-strong transition"
          >
            What is PNG?
          </Link>
          <Link
            href="/learn/what-is-ico"
            className="rounded-lg border border-edge bg-surface-raised px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink hover:border-edge-strong transition"
          >
            Favicon.ico
          </Link>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary-hover ml-1 transition"
          >
            <span>All Guides</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
