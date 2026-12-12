import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { FileCheck } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Terms of Use | Squeeze',
  description:
    'Simple terms of use for Squeeze — free open-source browser file tools for students and everyday work.',
  alternates: {
    canonical: 'https://trysqueeze.online/terms',
  },
};

export default function TermsPage() {
  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6">
        <div className="mx-auto max-w-3xl studio-tray">
          <article className="studio-card p-6 sm:p-10 space-y-8 text-sm leading-relaxed text-ink-muted">
            <header className="space-y-3 pb-6 border-b border-edge">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft border border-primary-border text-primary text-xs font-semibold">
                <FileCheck className="h-3.5 w-3.5" />
                <span>Simple Terms</span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-ink">
                Terms of Use
              </h1>
              <p className="text-xs text-ink-subtle">Last updated: December 2026</p>
            </header>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">1. Free for school, personal &amp; creative use</h2>
              <p>
                Squeeze is free to use on any device without signing up. You keep 100% ownership and rights over every photo, diagram, PDF, or file you prepare with Squeeze.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">2. Your files stay yours</h2>
              <p>
                Because conversion happens on your own computer or phone inside your browser, Squeeze never claims rights to your files, never stores copies, and never trains on your documents.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">3. Keeping backups &amp; double-checking forms</h2>
              <p>
                Squeeze provides tools &ldquo;as is&rdquo; with care to preserve clarity and proportions. Always keep a copy of important originals and preview downloaded files before submitting high-stakes exam or scholarship forms.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-ink">4. Open-Source License</h2>
              <p>
                The Squeeze project source code is shared openly under the MIT License on GitHub. Questions? Visit our{' '}
                <Link href="/contact" className="text-primary underline">
                  Contact page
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
