import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ExternalLink,
  HelpCircle,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { GithubIcon } from '@/components/SocialIcons';

export const metadata: Metadata = {
  title: 'Contact & Help | Squeeze',
  description:
    'Get in touch with the Squeeze team for feedback, bug reports, or privacy questions.',
  alternates: {
    canonical: 'https://trysqueeze.online/contact',
  },
};

export default function ContactPage() {
  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6">
        <div className="mx-auto max-w-4xl studio-tray">
          <article className="studio-card p-6 sm:p-10 space-y-10 text-sm leading-relaxed text-ink-muted">
            <header className="space-y-4 pb-6 border-b border-edge">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-soft border border-accent-border text-accent text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Free &amp; Open-Source Toolkit</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                Contact &amp; Support
              </h1>
              <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
                Found a bug, have a feature idea for students, or need help preparing a file? Send us a note and we&apos;ll get back within 1–2 days.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="studio-tile p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border text-primary">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-ink">Email Us</h2>
                    <p className="text-xs text-ink-muted">Questions, feedback &amp; privacy requests</p>
                  </div>
                </div>
                <p className="text-xs text-ink-muted pt-1">
                  Write directly to our support inbox:
                </p>
                <a
                  href="mailto:contact@trysqueeze.online"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline underline-offset-4"
                >
                  <span>contact@trysqueeze.online</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="studio-tile p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-inner)] bg-surface-strong border border-edge text-ink">
                    <GithubIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-ink">GitHub Issues</h2>
                    <p className="text-xs text-ink-muted">Report a bug or suggest a new student tool</p>
                  </div>
                </div>
                <p className="text-xs text-ink-muted pt-1">
                  Open an issue or track updates publicly:
                </p>
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze/issues"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-ink hover:text-primary underline underline-offset-4"
                >
                  <span>github.com/taoqeersarwerco-arch/Squeeze</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <section className="space-y-4 pt-4 border-t border-edge">
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                <Lock className="h-4 w-4 text-accent" />
                <span>About Squeeze</span>
              </h2>
              <div className="studio-tile p-5 space-y-3 text-xs text-ink-muted leading-relaxed">
                <p>
                  <strong className="text-ink font-semibold">100% Free Utility:</strong> Squeeze is a free browser toolkit for students and everyday users. No sign-ups, no paywalls, and no watermarks.
                </p>
                <p>
                  <strong className="text-ink font-semibold">Private Processing:</strong> Your photos and files never travel to a remote server—everything is processed directly inside your own browser.
                </p>
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-edge">
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-primary" />
                <span>Quick Answers</span>
              </h2>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="studio-tile p-4 space-y-1.5">
                  <p className="font-semibold text-ink">Is Squeeze completely free?</p>
                  <p className="text-ink-muted leading-relaxed">
                    Yes. Because conversions run right on your own computer or phone instead of expensive servers, we keep every tool free to use.
                  </p>
                </div>
                <div className="studio-tile p-4 space-y-1.5">
                  <p className="font-semibold text-ink">Need more details on privacy?</p>
                  <p className="text-ink-muted leading-relaxed">
                    Read our{' '}
                    <Link href="/security" className="text-primary underline">
                      Security Guide
                    </Link>{' '}
                    or{' '}
                    <Link href="/privacy" className="text-primary underline">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </section>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
