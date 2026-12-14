export const MAX_ITERATIONS = 12;
export const DPI_LADDER = [200, 150, 120, 96, 72] as const;
export const MIN_QUALITY = 0.35;
export const MAX_QUALITY = 0.94;

export type SizeTargetResult<T = Blob> =
  | { status: 'hit'; payload: T; bytes: number; iterations: number }
  | { status: 'best-effort'; payload: T; bytes: number; shortfallBytes: number; iterations: number }
  | { status: 'impossible'; smallestAchievable: number; payload: T; suggestion: string; iterations: number };

export interface BoundedSizeSearchOptions<T> {
  targetBytes: number;
  maxIterations?: number;
  minQuality?: number;
  maxQuality?: number;
  dpiLadder?: readonly number[];
  signal?: AbortSignal;
  impossibleSuggestion?: string;
  onProgress?: (info: { dpi: number; iteration: number; maxIterations: number; bestBytes: number | null }) => void;
  /**
   * Produces a candidate payload and byte length at (dpi, quality).
   */
  encode: (dpi: number, quality: number) => Promise<{ payload: T; bytes: number }>;
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Operation cancelled.', 'AbortError');
  }
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Formally bounded bisection search over JPEG/PDF quality nested inside a finite DPI ladder.
 * Total evaluations per run are strictly capped at <= dpiLadder.length * maxIterations.
 */
export async function boundedSizeTargetSearch<T>(
  options: BoundedSizeSearchOptions<T>
): Promise<SizeTargetResult<T>> {
  const maxIterations = Math.max(1, Math.min(MAX_ITERATIONS, options.maxIterations ?? MAX_ITERATIONS));
  const minQ = options.minQuality ?? MIN_QUALITY;
  const maxQ = options.maxQuality ?? MAX_QUALITY;
  const dpiLadder = options.dpiLadder ?? DPI_LADDER;
  const targetBytes = Math.max(1, Math.floor(options.targetBytes));

  let totalIterations = 0;
  let smallestPayload: T | null = null;
  let smallestBytes = Number.POSITIVE_INFINITY;

  for (const dpi of dpiLadder) {
    throwIfAborted(options.signal);

    // Quick upper probe at maxQ for this DPI step before wasting bisection steps if already <= target
    let lo = minQ;
    let hi = maxQ;
    let passHit: { payload: T; bytes: number } | null = null;
    let evalCountThisDpi = 0;

    // Step 1: check minQ fast so we skip futile bisection on DPIS that cannot possibly fit at MIN_QUALITY
    if (evalCountThisDpi < maxIterations) {
      throwIfAborted(options.signal);
      const minTry = await options.encode(dpi, lo);
      evalCountThisDpi++;
      totalIterations++;
      if (minTry.bytes < smallestBytes) {
        smallestBytes = minTry.bytes;
        smallestPayload = minTry.payload;
      }
      options.onProgress?.({
        dpi,
        iteration: totalIterations,
        maxIterations: dpiLadder.length * maxIterations,
        bestBytes: Number.isFinite(smallestBytes) ? smallestBytes : null,
      });
      await yieldToEventLoop();

      if (minTry.bytes > targetBytes) {
        // Even minimum quality at this DPI is too large -> step down DPI immediately
        continue;
      }
      passHit = minTry;
    }

    // Step 2: if minQ fit, check maxQ; if even maxQ fits, immediate crisp hit!
    if (evalCountThisDpi < maxIterations) {
      throwIfAborted(options.signal);
      const maxTry = await options.encode(dpi, hi);
      evalCountThisDpi++;
      totalIterations++;
      if (maxTry.bytes < smallestBytes) {
        smallestBytes = maxTry.bytes;
        smallestPayload = maxTry.payload;
      }
      options.onProgress?.({
        dpi,
        iteration: totalIterations,
        maxIterations: dpiLadder.length * maxIterations,
        bestBytes: Number.isFinite(smallestBytes) ? smallestBytes : null,
      });
      await yieldToEventLoop();

      if (maxTry.bytes <= targetBytes) {
        return {
          status: 'hit',
          payload: maxTry.payload,
          bytes: maxTry.bytes,
          iterations: totalIterations,
        };
      }
    }

    // Step 3: bisection between lo (fits) and hi (exceeds target) strictly bounded to <= maxIterations
    while (evalCountThisDpi < maxIterations && hi - lo > 0.01) {
      throwIfAborted(options.signal);
      const mid = (lo + hi) / 2;
      const midTry = await options.encode(dpi, mid);
      evalCountThisDpi++;
      totalIterations++;

      if (midTry.bytes < smallestBytes) {
        smallestBytes = midTry.bytes;
        smallestPayload = midTry.payload;
      }
      options.onProgress?.({
        dpi,
        iteration: totalIterations,
        maxIterations: dpiLadder.length * maxIterations,
        bestBytes: Number.isFinite(smallestBytes) ? smallestBytes : null,
      });

      if (midTry.bytes <= targetBytes) {
        passHit = midTry;
        lo = mid;
      } else {
        hi = mid;
      }
      await yieldToEventLoop();
    }

    if (passHit) {
      return {
        status: 'hit',
        payload: passHit.payload,
        bytes: passHit.bytes,
        iterations: totalIterations,
      };
    }
  }

  if (smallestPayload === null) {
    throw new Error('Size target search produced no output.');
  }

  const shortfallBytes = Math.max(0, smallestBytes - targetBytes);
  // Treat near-misses (within 15% of target) as best-effort; severe overages as impossible
  if (smallestBytes <= targetBytes * 1.15) {
    return {
      status: 'best-effort',
      payload: smallestPayload,
      bytes: smallestBytes,
      shortfallBytes,
      iterations: totalIterations,
    };
  }

  return {
    status: 'impossible',
    smallestAchievable: smallestBytes,
    payload: smallestPayload,
    suggestion:
      options.impossibleSuggestion ??
      `${Math.round(targetBytes / 1024)} KB can't be reached at this size. Crop tighter, trim extra pages, or switch to a simpler preset.`,
    iterations: totalIterations,
  };
}
