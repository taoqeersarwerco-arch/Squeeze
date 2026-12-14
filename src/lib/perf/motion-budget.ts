export const REDUCE_MOTION_STORAGE_KEY = 'squeeze-reduce-motion';
export const SHADER_DEGRADED_STORAGE_KEY = 'squeeze-shader-degraded';
export const REDUCE_MOTION_EVENT = 'squeeze:reduce-motion-change';
export const MIN_ACCEPTABLE_SHADER_FPS = 40;

type JobListener = (activeCount: number) => void;
const jobListeners = new Set<JobListener>();
let activeWorkerJobs = 0;

export function beginWorkerJob(): () => void {
  activeWorkerJobs += 1;
  jobListeners.forEach((cb) => cb(activeWorkerJobs));
  let released = false;
  return () => {
    if (released) return;
    released = true;
    activeWorkerJobs = Math.max(0, activeWorkerJobs - 1);
    jobListeners.forEach((cb) => cb(activeWorkerJobs));
  };
}

export function getActiveWorkerJobCount(): number {
  return activeWorkerJobs;
}

export function subscribeWorkerJobs(listener: JobListener): () => void {
  jobListeners.add(listener);
  listener(activeWorkerJobs);
  return () => {
    jobListeners.delete(listener);
  };
}

export function computeMedianFps(frameDeltasMs: number[]): number {
  const valid = frameDeltasMs.filter((ms) => Number.isFinite(ms) && ms > 0);
  if (valid.length === 0) return 60;
  const sorted = [...valid].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const medianDelta =
    sorted.length % 2 === 1
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round((1000 / Math.max(1, medianDelta)) * 10) / 10;
}

export function isShaderAutoDegraded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SHADER_DEGRADED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markShaderAutoDegraded(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHADER_DEGRADED_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota errors
  }
}

export function getStoredReduceMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(REDUCE_MOTION_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setStoredReduceMotion(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(REDUCE_MOTION_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(REDUCE_MOTION_STORAGE_KEY);
    }
    document.documentElement.dataset.reduceMotion = enabled ? '1' : '0';
    window.dispatchEvent(new CustomEvent(REDUCE_MOTION_EVENT, { detail: enabled }));
  } catch {
    // Ignore storage errors
  }
}

export function shouldEnableShader(opts?: {
  saveData?: boolean;
  osReducedMotion?: boolean;
  userReducedMotion?: boolean;
  autoDegraded?: boolean;
}): boolean {
  const conn =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      : undefined;
  const saveData = opts?.saveData ?? Boolean(conn?.saveData);
  const osReduced =
    opts?.osReducedMotion ??
    (typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const userReduced = opts?.userReducedMotion ?? getStoredReduceMotion();
  const degraded = opts?.autoDegraded ?? isShaderAutoDegraded();

  return !saveData && !osReduced && !userReduced && !degraded;
}
