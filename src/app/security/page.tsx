import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  EyeOff,
  ExternalLink,
  FileCode,
  Lock,
  ServerOff,
  ShieldCheck,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { GithubIcon } from '@/components/SocialIcons';

export const metadata: Metadata = {
  title: 'Security & Privacy Guarantee | Squeeze',
  description:
    'Learn how Squeeze keeps your files completely private. Everything happens inside your browser with zero file uploads.',
  alternates: {
    canonical: 'https://trysqueeze.online/security',
  },
};

export default function SecurityPage() {
  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink overflow-x-hidden">
      <Navbar />

      <main className="relative z-10 flex-1 pt-28 pb-20 px-4 sm:px-6">
        <div className="mx-auto max-w-4xl studio-tray">
          <article className="studio-card p-6 sm:p-10 space-y-10 text-sm leading-relaxed text-ink-muted">
            <header className="space-y-4 pb-6 border-b border-edge">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-soft border border-accent-border text-accent text-xs font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Private by Design</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
                Security &amp; File Privacy
              </h1>
              <p className="text-base text-ink-muted max-w-2xl leading-relaxed">
                Your photos, scans, and assignments never leave your computer or phone. Squeeze does all the work locally inside your web browser.
              </p>
            </header>

            <section className="space-y-4">
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                <Lock className="h-5 w-5 text-accent" />
                <span>How Squeeze protects your files</span>
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <ServerOff className="h-4 w-4 text-accent" />
                    <span>No File Uploads</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    When you drop an image into Squeeze, nothing gets sent over the internet. Everything stays inside your own browser tab.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <Cpu className="h-4 w-4 text-accent" />
                    <span>Runs on Your Own Device</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Resizing, format conversion, and shrinking run right on your laptop or phone processor in the background so the page stays smooth.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <EyeOff className="h-4 w-4 text-accent" />
                    <span>Removes Hidden Camera Info</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Phone photos often hide GPS location and device details inside the file. Squeeze strips those hidden tags automatically when converting.
                  </p>
                </div>

                <div className="studio-tile p-5 space-y-2">
                  <div className="flex items-center gap-2 text-ink font-semibold text-sm">
                    <FileCode className="h-4 w-4 text-accent" />
                    <span>Open-Source Code</span>
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Our full source code is open on GitHub under the MIT License so anyone can verify that no hidden uploads exist.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-edge">
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-accent" />
                <span>Check it yourself in 10 seconds</span>
              </h2>
              <div className="studio-tile p-5 space-y-3 text-xs text-ink-muted">
                <p className="leading-relaxed">
                  Want proof that your files stay on your device? You can check right in your browser:
                </p>
                <ol className="list-decimal list-inside space-y-2 text-ink-muted">
                  <li>
                    Press <kbd className="px-1.5 py-0.5 rounded bg-surface-strong border border-edge text-ink">F12</kbd> (or right-click and pick <em>Inspect</em>) and open the <strong>Network</strong> tab.
                  </li>
                  <li>Drop any image into Squeeze and convert or shrink it.</li>
                  <li>
                    <strong className="text-accent">Result:</strong> Zero bytes of your file are sent over the network. Even turning off Wi-Fi still works once the page is open.
                  </li>
                </ol>
              </div>
            </section>

            <section className="space-y-4 pt-4 border-t border-edge">
              <h2 className="text-lg font-bold text-ink">Source Code &amp; Contact</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <a
                  href="https://github.com/taoqeersarwerco-arch/Squeeze"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="studio-tile p-5 hover:border-edge-strong transition-colors group"
                >
                  <div className="flex items-center justify-between text-sm font-semibold text-ink group-hover:text-primary">
                    <div className="flex items-center gap-2">
                      <GithubIcon className="h-4 w-4" />
                      <span>GitHub Repository</span>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-xs text-ink-muted mt-2">
                    Read the source code or report an issue directly on GitHub.
                  </p>
                </a>

                <Link
                  href="/contact"
                  className="studio-tile p-5 hover:border-edge-strong transition-colors group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-sm font-semibold text-ink group-hover:text-primary">
                    <span>Have a security question?</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                  <p className="text-xs text-ink-muted mt-2">
                    Reach out anytime at contact@trysqueeze.online.
                  </p>
                </Link>
              </div>
            </section>
          </article>
        </div>
      </main>

      <Footer />
    </div>
  );
}
