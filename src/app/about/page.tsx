import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Cpu,
  EyeOff,
  FileText,
  GraduationCap,
  HeartHandshake,
  Image as ImageIcon,
  Lock,
  Sparkles,
  WifiOff,
  Zap,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { GithubIcon } from '@/components/SocialIcons';

export const metadata: Metadata = {
  title: 'About Squeeze | Free Student File Toolkit',
  description:
    'Learn how Squeeze helps students shrink photos, switch formats, and keep study files private—without uploading anything to a server.',
  alternates: {
    canonical: 'https://trysqueeze.online/about',
  },
};

export default function AboutPage() {
  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6">
        <div className="mx-auto max-w-4xl studio-tray">
          <article className="studio-card p-6 sm:p-10 space-y-10 text-sm leading-relaxed text-ink-muted">
            <header className="space-y-4 pb-6 border-b border-edge">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft border border-primary-border text-primary text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Private Browser Studio</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                Simple, private file tools built for students &amp; everyday work.
              </h1>
              <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
                Most file websites ask you to upload your assignments, ID photos, or notes to a stranger&apos;s computer, wait in a queue, and deal with annoying limits. Squeeze works right inside your browser so your files stay on your own device.
              </p>
            </header>

            <section className="space-y-4">
              <h2 className="text-xl font-bold text-ink tracking-tight">What Squeeze does</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <ImageIcon className="h-4 w-4 text-accent" />
                    <span>Image Tools · Ready</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Shrink camera photos, switch between JPG, PNG, WebP, SVG, and website icons (.ico), and clean up filenames in seconds.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <FileText className="h-4 w-4 text-primary" />
                    <span>PDF Tools · Ready</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Shrink heavy PDFs to fit portal limits, combine class reports, split long chapters, and sign forms without uploading them.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    <span>Exam &amp; Portal Tools · Ready</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    One-click exam photo presets, 4-up lecture slide printouts, cleaned whiteboard scans, and ZIP bundles.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-edge">
              <h2 className="text-xl font-bold text-ink tracking-tight">Why students trust it</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <Lock className="h-4 w-4 text-accent" />
                    <span>Stays 100% on your device</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Your browser does the converting directly on your laptop or phone. No servers ever see your passport photo, lab report, or drafts.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <Zap className="h-4 w-4 text-primary" />
                    <span>Fast multi-file processing</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Drop 20 photos at once—Squeeze runs them smoothly in the background and packs everything into one tidy ZIP download.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <EyeOff className="h-4 w-4 text-accent" />
                    <span>Strips hidden location tags</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Removes hidden GPS coordinates and camera info from photos automatically before you share them online.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <WifiOff className="h-4 w-4 text-primary" />
                    <span>Works even offline</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Once loaded, you can turn off Wi-Fi on a train or in an exam hall lobby and keep shrinking or converting files.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-edge">
              <h2 className="text-xl font-bold text-ink tracking-tight flex items-center gap-2">
                <Cpu className="h-5 w-5 text-accent" />
                <span>Supported Image Formats</span>
              </h2>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="studio-tile p-4 space-y-1">
                  <p className="font-semibold text-ink">JPG / JPEG</p>
                  <p className="text-ink-muted">Standard camera photos and portal uploads that need small file sizes.</p>
                </div>
                <div className="studio-tile p-4 space-y-1">
                  <p className="font-semibold text-ink">PNG</p>
                  <p className="text-ink-muted">Crisp diagrams, screenshots, and logos with clear transparent backgrounds.</p>
                </div>
                <div className="studio-tile p-4 space-y-1">
                  <p className="font-semibold text-ink">WebP</p>
                  <p className="text-ink-muted">Super-light modern format for websites, blogs, and portfolios.</p>
                </div>
                <div className="studio-tile p-4 space-y-1">
                  <p className="font-semibold text-ink">SVG &amp; ICO</p>
                  <p className="text-ink-muted">Sharp icons that scale to any size, plus multi-size browser favicons.</p>
                </div>
              </div>
            </section>

            <footer className="pt-6 border-t border-edge flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <HeartHandshake className="h-4 w-4 text-accent" />
                <span>Free, open source under MIT License.</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface border border-edge text-xs font-semibold text-ink hover:border-edge-strong transition-colors"
                >
                  <GithubIcon className="h-3.5 w-3.5" />
                  <span>GitHub</span>
                </a>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary-hover transition-colors"
                >
                  <span>Open Squeeze</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </footer>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
