let cachedNativeHeif: boolean | null = null;
let cachedProbePromise: Promise<boolean> | null = null;

/**
 * Probes whether the current browser decodes HEIC/HEIF natively via createImageBitmap().
 * On first call without a real sample blob, inspects browser engine support conservatively and
 * updates/caches definitively once any HEIC file is tested with tryDecodeNativeHeif().
 */
export async function canDecodeHeifNatively(sampleHeic?: Blob): Promise<boolean> {
  if (cachedNativeHeif !== null) return cachedNativeHeif;
  if (typeof createImageBitmap === 'undefined') return false;

  if (sampleHeic) {
    cachedProbePromise ??= (async () => {
      try {
        const bmp = await createImageBitmap(sampleHeic);
        bmp.close();
        cachedNativeHeif = true;
        return true;
      } catch {
        cachedNativeHeif = false;
        return false;
      }
    })();
    return cachedProbePromise;
  }

  // Heuristic check before a sample file arrives: only Safari (WebKit without Chrome/Chromium) decodes HEIC natively
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    const isSafari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|FxiOS|Firefox/i.test(ua);
    return isSafari;
  }
  return false;
}

export function resetHeifSupportCache() {
  cachedNativeHeif = null;
  cachedProbePromise = null;
}
