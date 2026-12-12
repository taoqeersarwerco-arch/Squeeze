import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
import { LiquidBackground } from '@/components/LiquidBackground';
import { ThemeProvider } from '@/components/ThemeProvider';
import { DEFAULT_THEME_MODE, THEME_STORAGE_KEY, THEME_TOKENS } from '@/lib/theme';

const inter = localFont({
  src: './fonts/inter-var.woff2',
  variable: '--font-inter',
  weight: '100 900',
  display: 'swap',
});

const jetbrainsMono = localFont({
  src: './fonts/jetbrains-mono-var.woff2',
  variable: '--font-jetbrains-mono',
  weight: '100 800',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: THEME_TOKENS.light.background,
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://www.trysqueeze.online'),
  alternates: {
    canonical: '/',
  },
  title: {
    default: 'Free Image Converter & Compressor (100% In-Browser) | Squeeze',
    template: '%s | Squeeze',
  },
  description:
    'Convert and compress JPG, PNG, WebP, SVG, and ICO images 100% in your browser. Zero file uploads, complete privacy, instant downloads, and $0 cost.',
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
    title: 'Free Image Converter & Compressor (100% In-Browser) | Squeeze',
    description:
      'Convert and compress JPG, PNG, WebP, SVG, and ICO images 100% in your browser. Zero file uploads, complete privacy, and instant downloads.',
    type: 'website',
    locale: 'en_US',
    siteName: 'Squeeze',
    url: 'https://www.trysqueeze.online',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Image Converter & Compressor (100% In-Browser) | Squeeze',
    description:
      'Convert and compress JPG, PNG, WebP, SVG, and ICO images 100% in your browser. Zero file uploads, complete privacy, and instant downloads.',
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('${THEME_STORAGE_KEY}');
    var mode = (stored === 'dark' || stored === 'light') ? stored : '${DEFAULT_THEME_MODE}';
    var root = document.documentElement;
    root.dataset.theme = mode;
    if (mode === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const adClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME_MODE}
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="relative min-h-full flex flex-col font-sans bg-background text-ink overflow-x-hidden">
        {adClientId && (
          <Script
            id="adsbygoogle-init"
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClientId}`}
            crossOrigin="anonymous"
            strategy="lazyOnload"
          />
        )}
        <ThemeProvider>
          <LiquidBackground />
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
