import React from 'react';
import type { Metadata } from 'next';
import { Navbar, Footer } from '@/components';
import { FileText, Shield, AlertTriangle, Scale, Cpu, Globe } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Terms of Service and acceptable use guidelines for Squeeze in-browser file conversion and perceptual compression tools.',
  alternates: {
    canonical: 'https://www.trysqueeze.online/terms',
  },
  openGraph: {
    title: 'Terms of Service | Squeeze',
    description:
      'Official terms and usage conditions governing the Squeeze in-browser processing tools.',
    url: 'https://www.trysqueeze.online/terms',
    siteName: 'Squeeze',
    images: [
      {
        url: 'https://www.trysqueeze.online/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Squeeze Terms of Service',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
};

export default function TermsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Squeeze Terms of Service',
    description:
      'Official terms of service and developer API usage agreement for Squeeze.',
    url: 'https://www.trysqueeze.online/terms',
    publisher: {
      '@type': 'Organization',
      name: 'Squeeze',
      url: 'https://www.trysqueeze.online',
    },
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-transparent text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Navbar />

      <main className="relative z-10 flex-1 py-12 sm:py-20 px-4 sm:px-6">
        <article
          className="mx-auto max-w-4xl rounded-2xl border border-edge bg-[var(--glass-surface)] backdrop-blur-2xl p-6 sm:p-12 shadow-[var(--glass-shadow-strong)] space-y-10 text-sm leading-relaxed text-ink-muted"
          style={{ boxShadow: 'var(--glass-inset)' }}
        >
          {/* Header */}
          <header className="border-b border-edge pb-8">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-surface-raised border border-edge px-3 py-1 text-xs font-semibold text-ink-muted mb-4">
              <Scale className="h-4 w-4 text-secondary" /> Terms of Service &amp; Acceptable Use
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
              Terms of Service
            </h1>
            <p className="text-xs text-ink-muted mt-2">
              Effective Date: October 13, 2026 &bull; Domain: <strong className="text-ink">trysqueeze.online</strong>
            </p>
          </header>

          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <FileText className="h-4 w-4 text-secondary" /> 1. Acceptance of Terms
            </h2>
            <p>
              By accessing, browsing, or utilizing <strong>Squeeze</strong> (&quot;the Service,&quot; accessible at `https://www.trysqueeze.online`) and its client-side processing tools, you agree to be bound by these Terms of Service.
            </p>
            <p className="text-ink-muted">
              If you do not agree to all provisions contained herein, you must immediately discontinue use of the website and all related services.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Cpu className="h-4 w-4 text-secondary" /> 2. Description of the Service
            </h2>
            <p>
              Squeeze provides high-performance graphic manipulation utilities, including format conversion between PNG, JPG, WebP, SVG, and ICO, multi-res icon creation, vector tracing, and perceptual SSIM-guided compression.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>
                <strong>Client-Side Engine:</strong> The web-based tools execute directly in the user&apos;s browser via Web Workers and HTML5 Canvas with zero remote server file uploads.
              </li>
              <li>
                <strong>Open-Source Package:</strong> Core utility algorithms are open-source and available via the MIT-licensed repository and `trysqueeze` package.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Shield className="h-4 w-4 text-secondary" /> 3. Intellectual Property &amp; User Content Rights
            </h2>
            <p className="text-ink font-medium">
              You retain whatever intellectual property rights, copyright, and title you already hold in the images and media you process through Squeeze. Squeeze claims zero ownership, title, or interest in your content.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>
                <strong>No Transfer of Ownership:</strong> Processing media through Squeeze does not transfer any intellectual property rights to Squeeze. Squeeze acquires no license to use, display, or distribute your images.
              </li>
              <li>
                <strong>User Authority &amp; Permissions:</strong> You represent and warrant that you hold all necessary rights, licenses, permissions, or legal authority to convert, compress, or process any files you submit to the Service.
              </li>
              <li>
                <strong>No Scraping or AI Model Training:</strong> Because our browser converter does not upload your files to our servers, your images are never stored, indexed, or used to train generative artificial intelligence or machine learning models.
              </li>
              <li>
                <strong>Squeeze Intellectual Property:</strong> The Squeeze website, logo, visual design, custom CSS, algorithmic workflows, and documentation are protected by copyright, trademark, and other applicable laws.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" /> 4. Acceptable Use Policy
            </h2>
            <p>
              You agree not to use the Service or its client tools for any unlawful, malicious, or abusive activities, including but not limited to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>Processing, encoding, or transmitting child sexual abuse material (CSAM) or any non-consensual exploitative imagery.</li>
              <li>Attempting to inject malicious code, trojan horses, buffer overflow payloads, or malicious SVG script tags intended to compromise client browsers or remote systems.</li>
              <li>Executing automated denial-of-service (DoS) or distributed denial-of-service (DDoS) attacks against our infrastructure or domain.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Globe className="h-4 w-4 text-secondary" /> 5. Disclaimer of Warranties
            </h2>
            <p className="text-ink-muted">
              THE SERVICE IS PROVIDED STRICTLY ON AN &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; BASIS WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, OR NON-INFRINGEMENT.
            </p>
            <p className="text-ink-muted">
              Because file encoding relies upon client browser engines, WebAssembly runtimes, and local device hardware, Squeeze does not warrant that conversions will be completely error-free or uninterrupted across all operating systems and hardware configurations.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Scale className="h-4 w-4 text-secondary" /> 6. Limitation of Liability
            </h2>
            <p className="text-ink-muted">
              TO THE MAXIMUM EXTENT PERMITTED UNDER APPLICABLE LAW, IN NO EVENT SHALL SQUEEZE, ITS FOUNDERS, OPERATORS, OR AFFILIATES BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES (INCLUDING LOSS OF PROFITS, DATA, USE, OR GOODWILL) ARISING OUT OF OR IN CONNECTION WITH YOUR USE OF OR INABILITY TO USE THE SERVICE, REGARDLESS OF THE LEGAL THEORY.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink">7. Third-Party Advertisements &amp; Links</h2>
            <p className="text-ink-muted">
              The Service may feature third-party advertisements (such as Google AdSense) or links to external websites. Squeeze is not responsible for the content, privacy policies, or business practices of any third-party websites or ad networks.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink">8. Modifications to the Terms</h2>
            <p className="text-ink-muted">
              We reserve the right to revise or replace these Terms of Service at any time. When material changes occur, we will update the &quot;Effective Date&quot; at the top of this document. Continued use of the platform after updates take effect constitutes your binding agreement to the revised terms.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-3 border-t border-edge pt-6">
            <h2 className="text-lg font-bold text-ink">9. Contact Information</h2>
            <p className="text-ink-muted">
              For legal inquiries, copyright concerns, or questions regarding these Terms:
            </p>
            <div className="rounded-xl border border-edge bg-surface-code text-zinc-200 p-4 text-xs font-mono space-y-1">
              <p><span className="text-ink-subtle">Legal Contact:</span> <a href="mailto:contact@trysqueeze.online" className="text-secondary underline underline-offset-2">contact@trysqueeze.online</a></p>
              <p><span className="text-ink-subtle">Official Website:</span> <a href="https://www.trysqueeze.online" className="text-ink-muted">https://www.trysqueeze.online</a></p>
            </div>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}
