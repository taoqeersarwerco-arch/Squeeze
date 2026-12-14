const CACHE_VERSION = 'squeeze-shell-v1';

const PRECACHE_ROUTES = [
  '/',
  '/manifest.webmanifest',
  '/theme-init.js',
  '/logo.svg',
  '/logo-app.svg',
  '/workers/conversion.worker.js',
  '/workers/pdf.worker.min.mjs',
  '/workers/tesseract/worker.min.js',
  '/student/portal-squeezer',
  '/student/ocr',
  '/student/scan-notes',
  '/student/slides-handout',
  '/student/markdown-to-pdf',
  '/tools/zip',
  '/pdf/merge',
  '/pdf/compress',
  '/pdf/split',
  '/pdf/organize',
  '/pdf/edit',
  '/pdf/to-image',
  '/tools/image-to-pdf',
  '/tools/image-to-prompt',
  '/security',
  '/privacy',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_ROUTES.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => undefined)
        )
      );
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('squeeze-shell-') && k !== CACHE_VERSION)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Leave cross-origin requests (e.g. one-time Hugging Face / jsDelivr model downloads) untouched.
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  // Navigation requests: network-first, fall back to cached route or '/'
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return resp;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          const byPath = await caches.match(url.pathname);
          if (byPath) return byPath;
          return (await caches.match('/')) || Response.error();
        })
    );
    return;
  }

  // Same-origin static assets (JS chunks, CSS, bundled fonts, workers): cache-first with background refresh
  const isStaticAsset =
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/workers/') ||
    url.pathname.endsWith('.woff2') ||
    url.pathname.endsWith('.svg') ||
    url.pathname === '/theme-init.js';

  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.ok) {
              const copy = resp.clone();
              caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
            }
            return resp;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // Other same-origin GETs (RSC payloads, manifests, etc.): network-first with cache fallback
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
        }
        return resp;
      })
      .catch(async () => (await caches.match(req)) || Response.error())
  );
});
