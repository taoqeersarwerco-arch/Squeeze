/**
 * Content-Security-Policy and browser hardening headers for Squeeze.
 *
 * Why `'unsafe-inline'` appears in script-src:
 * Next.js static/PPR App Router pages emit inline `self.__next_f.push(...)`
 * hydration payloads; without nonces (which disable static offline SW caching
 * and `cacheComponents: true`), browsers require `'unsafe-inline'` to hydrate.
 * Load-bearing exfiltration protection comes from `form-action 'none'` plus
 * strict `connect-src` allowing only `'self'` and optional consented model CDNs.
 */
export function buildCspHeader(isDev: boolean = false): string {
  const scriptSources = [
    "'self'",
    "'unsafe-inline'",
    "'wasm-unsafe-eval'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(' ');

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "worker-src 'self' blob:",
    "connect-src 'self' https://huggingface.co https://cdn-lfs.huggingface.co https://cdn-lfs-us-1.huggingface.co https://cas-bridge.xethub.hf.co https://cdn.jsdelivr.net",
    "form-action 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    ...(isDev ? [] : ['upgrade-insecure-requests']),
  ];

  return directives.join('; ');
}

export const PERMISSIONS_POLICY_VALUE =
  'camera=(), microphone=(), geolocation=(), interest-cohort=()';
