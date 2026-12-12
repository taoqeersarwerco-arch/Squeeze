import React from 'react';
import type { Metadata } from 'next';
import { Navbar, Footer } from '@/components';
import { ShieldCheck, Lock, EyeOff, Database, Cookie, FileText, CheckCircle2 } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy | Browser Zero-Upload Engine',
  description:
    'Squeeze operates on a 100% zero-upload model where file conversions and compressions run locally in client memory. Learn about our in-browser engine and EXIF sanitization.',
  alternates: {
    canonical: 'https://www.trysqueeze.online/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | Squeeze Browser Engine & Data Protection',
    description:
      'Browser file conversions run 100% locally in client memory with zero file uploads. Full privacy and EXIF stripping disclosures.',
    url: 'https://www.trysqueeze.online/privacy',
    siteName: 'Squeeze',
    images: [
      {
        url: 'https://www.trysqueeze.online/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Squeeze Privacy Policy',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
};

export default function PrivacyPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Squeeze Privacy Policy',
    description:
      'Official privacy policy detailing zero-upload browser conversion architecture, EXIF metadata sanitization, and ephemeral API transit data practices for Squeeze.',
    url: 'https://www.trysqueeze.online/privacy',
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
            <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary-soft border border-secondary-border px-3 py-1 text-xs font-semibold text-secondary mb-4">
              <ShieldCheck className="h-4 w-4" /> Zero-Upload Privacy Architecture
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
              Privacy Policy
            </h1>
            <p className="text-xs text-ink-muted mt-2">
              Last Updated &amp; Effective: October 13, 2026 &bull; Domain: <strong className="text-ink">trysqueeze.online</strong>
            </p>
          </header>

          {/* Quick Summary Highlights */}
          <div className="rounded-xl border border-edge bg-surface-raised p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <span className="font-bold text-secondary flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5" /> 100% Client-Side
              </span>
              <p className="text-ink-muted">
                Images never leave your browser for converter tools. Zero remote uploads.
              </p>
            </div>
            <div className="space-y-1">
              <span className="font-bold text-secondary flex items-center gap-1.5">
                <EyeOff className="h-3.5 w-3.5" /> Zero File Retention
              </span>
              <p className="text-ink-muted">
                No database or cloud storage of user graphic files. In-memory data released upon session close.
              </p>
            </div>
            <div className="space-y-1">
              <span className="font-bold text-secondary flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> EXIF Sanitization
              </span>
              <p className="text-ink-muted">
                Optional client-side removal of camera metadata and GPS coordinates.
              </p>
            </div>
          </div>

          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Lock className="h-4 w-4 text-secondary" /> 1. The Zero-Upload Client-Side Architecture
            </h2>
            <p>
              At <strong>Squeeze</strong> (&quot;we,&quot; &quot;our,&quot; or &quot;the Service&quot;), privacy is not merely a policy statement—it is the foundational technical architecture upon which our platform was designed.
            </p>
            <p>
              Traditional online image converters upload your confidential images to remote cloud servers, process them remotely, store them temporarily on disk, and expose you to server-side data leaks and unauthorized data scraping.
            </p>
            <p className="text-ink font-medium">
              Squeeze operates on a strict zero-upload model for all web converter utilities:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>
                <strong>Off-Thread Web Workers:</strong> Your source images are read directly into your device&apos;s local RAM via standard browser APIs (`FileReader`, `OffscreenCanvas`, Web Workers, and WebAssembly).
              </li>
              <li>
                <strong>Zero Server Transmission:</strong> During image conversion, resizing, and compression in the web app, <em>zero image bytes are transmitted over the network</em>. You can verify this at any time by disconnecting your internet connection or inspecting your browser&apos;s Network Developer Tools.
              </li>
              <li>
                <strong>Release of Memory References:</strong> Once you download your converted image or navigate away, in-memory object references and Canvas buffer allocations are released for standard browser garbage collection, without persistent local caching by Squeeze.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <EyeOff className="h-4 w-4 text-secondary" /> 2. Information Handled During Browser Conversion
            </h2>
            <p>
              When utilizing our web-based image conversion tools, Squeeze <strong>does not receive, collect, inspect, monetize, or store</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>The photographic or graphic contents of your files.</li>
              <li>Personal photographs, family images, private documents, or commercial artwork.</li>
              <li>Embedded geolocation data, camera serial numbers, or facial biometric features.</li>
              <li>User passwords, credit card credentials, or mandatory personal account profiles.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Database className="h-4 w-4 text-secondary" /> 3. Local Storage Inventory &amp; Client State
            </h2>
            <p>
              Squeeze utilizes your browser&apos;s local storage (`localStorage`) strictly to preserve your interface preferences without requiring user accounts:
            </p>
            <div className="rounded-xl border border-edge bg-surface-raised overflow-x-auto my-3">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-edge text-ink-muted uppercase text-[11px] bg-[var(--glass-surface)]">
                  <tr>
                    <th className="py-2.5 px-4">Key Identifier</th>
                    <th className="py-2.5 px-4">Purpose</th>
                    <th className="py-2.5 px-4">Storage Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge text-ink-muted font-mono text-[11px]">
                  <tr>
                    <td className="py-2.5 px-4 text-secondary">squeeze-theme</td>
                    <td className="py-2.5 px-4 font-sans text-ink-muted">Stores your preferred Paper Light or Obsidian Dark studio theme.</td>
                    <td className="py-2.5 px-4">Client Browser</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 text-secondary">squeeze_settings</td>
                    <td className="py-2.5 px-4 font-sans text-ink-muted">Stores global preferences (default quality, SSIM guard threshold, EXIF stripping toggle).</td>
                    <td className="py-2.5 px-4">Client Browser</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-ink-muted">
              You can clear these preferences at any time by clearing your browser cookies and site storage for `trysqueeze.online`.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Cookie className="h-4 w-4 text-secondary" /> 4. Cookies, Analytics &amp; Advertising
            </h2>
            <p>
              To maintain Squeeze as a 100% free resource for users worldwide, we may display unobtrusive third-party advertisements (such as Google AdSense).
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>
                <strong>Third-Party Ad Cookies:</strong> Google and third-party advertising vendors use cookies to serve ads based on your prior visits to this website or other websites on the internet.
              </li>
              <li>
                <strong>Opt-Out Controls:</strong> You may opt out of personalized advertising by visiting{' '}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink underline underline-offset-2 hover:text-ink"
                >
                  Google Ads Settings
                </a>{' '}
                or via the Network Advertising Initiative opt-out portal at{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink underline underline-offset-2 hover:text-ink"
                >
                  aboutads.info
                </a>.
              </li>
              <li>
                <strong>Essential Infrastructure Logs:</strong> When accessing our website, standard web server logs (including your IP address, browser user-agent, and HTTP request headers) are processed temporarily by our hosting infrastructure (Vercel) to maintain network security and defend against DDoS attacks.
              </li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <FileText className="h-4 w-4 text-secondary" /> 5. Privacy Rights Under GDPR, UK GDPR &amp; CCPA/CPRA
            </h2>
            <p>
              Regardless of your geographic location, we respect your comprehensive privacy rights:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-ink-muted">
              <li>
                <strong>Right to Access &amp; Portability:</strong> Since we do not retain your file content, there is no private media stored on our servers to export.
              </li>
              <li>
                <strong>Right to Erasure:</strong> Because Squeeze runs without user accounts or server-side file databases, you can wipe all local preferences simply by clearing browser site data.
              </li>
              <li>
                <strong>Do Not Sell My Personal Information:</strong> Squeeze does not sell, barter, or transfer personal information to data brokers.
              </li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-secondary" /> 6. Children&apos;s Privacy (COPPA Compliance)
            </h2>
            <p className="text-ink-muted">
              Squeeze does not knowingly solicit or collect personal identifiable information from children under the age of 13. Because our service requires no account registration and processes images entirely on the client&apos;s hardware, it is safe for educational and general audiences.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-3 border-t border-edge pt-6">
            <h2 className="text-lg font-bold text-ink">9. Contact Our Data Protection Team</h2>
            <p className="text-ink-muted">
              If you have any questions, security disclosures, or privacy inquiries regarding this Privacy Policy or our client-side architecture, please contact our team directly:
            </p>
            <div className="rounded-xl border border-edge bg-surface-code text-zinc-200 p-4 text-xs font-mono space-y-1">
              <p><span className="text-ink-subtle">Email:</span> <a href="mailto:contact@trysqueeze.online" className="text-secondary underline underline-offset-2">contact@trysqueeze.online</a></p>
              <p><span className="text-ink-subtle">Service:</span> Squeeze Digital Engine</p>
              <p><span className="text-ink-subtle">Website:</span> <a href="https://www.trysqueeze.online" className="text-ink-muted">https://www.trysqueeze.online</a></p>
            </div>
          </section>
        </article>
      </main>

      <Footer />
    </div>
  );
}
