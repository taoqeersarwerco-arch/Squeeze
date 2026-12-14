import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Privacy Policy | Squeeze',
  description:
    'Plain-English privacy policy for Squeeze: your photos and study files are processed locally on your device and never uploaded.',
  alternates: {
    canonical: 'https://trysqueeze.online/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6">
        <div className="mx-auto max-w-3xl studio-tray">
          <article className="studio-card p-6 sm:p-10 space-y-8 text-sm leading-relaxed text-ink-muted">
            <header className="space-y-3 pb-6 border-b border-edge">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-soft border border-accent-border text-accent text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Plain-English Privacy</span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-ink">
                Privacy Policy
              </h1>
              <p className="text-xs text-ink-subtle">Last updated: December 2026</p>
            </header>

            <div className="studio-tile p-5 space-y-2 border-accent-border/40 bg-accent-soft/40">
              <div className="flex items-center gap-2 font-bold text-ink text-sm">
                <Lock className="w-4 h-4 text-accent" />
                <span>The short version: we never see your files.</span>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                Squeeze runs right inside your browser on your own computer or phone. When you convert, resize, or shrink a file, it is never sent to a remote server and we cannot view, copy, or store it.
              </p>
            </div>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">1. What happens to files you drop into Squeeze</h2>
              <p>
                Files you select stay strictly inside temporary browser memory on your device. As soon as you click Clear or close the tab, that temporary copy is cleared.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">2. Hidden photo details (camera &amp; GPS location)</h2>
              <p>
                Photos taken on phones often carry hidden tags like where and when the photo was taken. When Squeeze converts or compresses your photo, it removes those hidden tags by default so your location isn&apos;t shared accidentally.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">3. What leaves vs. what is downloaded</h2>
              <p>
                <strong className="text-ink">What leaves your device:</strong> nothing you upload. Your browser saves only your light/dark theme choice and Reduce Motion preference locally. Squeeze uses zero accounts, no advertising scripts, no cookies, no third-party fonts, and no third-party trackers.
              </p>
              <p>
                <strong className="text-ink">First-party cookieless event counts &amp; optional feedback:</strong> tools send anonymous aggregate event names (<em>tool_started</em>, <em>tool_completed</em>, <em>tool_errored</em>, optional <em>model_download_*</em>, and thumbs-up/down <em>tool_feedback</em>) to Squeeze&apos;s own first-party endpoint (<span className="font-mono text-ink">/api/telemetry</span>). We never log filenames, file contents, image dimensions, IP tracking cookies, or personal identifiers.
              </p>
              <p>
                <strong className="text-ink">What is downloaded:</strong> only when you explicitly confirm a one-time AI download — the OCR language file for <em>Copy Text from Photo</em> (fetched once from <span className="font-mono text-ink">cdn.jsdelivr.net</span>) or the on-device vision model for <em>Image to Prompt</em> (fetched once from <span className="font-mono text-ink">huggingface.co</span>). You can inspect or delete cached models anytime on our{' '}
                <Link href="/security" className="text-primary underline">
                  Security page
                </Link>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">4. Questions?</h2>
              <p>
                Email us anytime at{' '}
                <a href="mailto:contact@trysqueeze.online" className="text-primary underline">
                  contact@trysqueeze.online
                </a>{' '}
                or read our{' '}
                <Link href="/security" className="text-primary underline">
                  Security Guide
                </Link>
                .
              </p>
            </section>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
