import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { LiquidBackground } from '@/components/LiquidBackground';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';
import { ThemeProvider } from '@/components/ThemeProvider';
import { SmoothScrollProvider } from '@/components/motion/SmoothScrollProvider';
import { DEFAULT_THEME_MODE, THEME_TOKENS } from '@/lib/theme';

const spaceGrotesk = localFont({
  src: './fonts/space-grotesk-var.woff2',
  variable: '--font-space-grotesk',
  weight: '400 700',
  display: 'swap',
});

const plusJakartaSans = localFont({
  src: './fonts/plus-jakarta-sans-var.woff2',
  variable: '--font-plus-jakarta-sans',
  weight: '400 700',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: './fonts/jetbrains-mono-var.woff2',
  variable: '--font-jetbrains-mono',
  weight: '100 800',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: THEME_TOKENS.dark.background,
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://www.trysqueeze.online'),
  alternates: {
    canonical: '/',
  },
  title: {
    default: 'Squeeze — Zero-Upload Student File & Image Studio',
    template: '%s | Squeeze',
  },
  description:
    'Prep, compress, convert, and package images and student files 100% in your browser. Zero file uploads, perceptual SSIM quality protection, and instant downloads.',
  keywords: [
    'free image converter online',
    'in-browser image compressor',
    'private image converter no upload',
    'convert png to webp',
    'png to ico favicon generator',
    'jpg to webp converter',
    'lossless image compressor',
    'client side image optimization',
  ],
  authors: [{ name: 'Squeeze' }],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'Squeeze — Zero-Upload Student File & Image Studio',
    description:
      'Convert and compress JPG, PNG, WebP, SVG, and ICO images 100% in your browser. Zero file uploads, complete privacy, and instant downloads.',
    type: 'website',
    locale: 'en_US',
    siteName: 'Squeeze',
    url: 'https://www.trysqueeze.online',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Squeeze — Zero-Upload Student File & Image Studio',
    description:
      'Convert and compress JPG, PNG, WebP, SVG, and ICO images 100% in your browser. Zero file uploads, complete privacy, and instant downloads.',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME_MODE}
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
      </head>
      <body className="relative min-h-full flex flex-col font-sans bg-background text-ink overflow-x-hidden">
        <ThemeProvider>
          <SmoothScrollProvider>
            <ServiceWorkerRegister />
            <LiquidBackground />
            {children}
          </SmoothScrollProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
