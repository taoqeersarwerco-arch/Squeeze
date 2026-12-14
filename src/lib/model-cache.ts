export type LocalModelId = 'florence2' | 'tesseract-eng' | 'tesseract-hin' | 'tesseract-ben';

export interface LocalModelSpec {
  id: LocalModelId;
  label: string;
  usedBy: string;
  approxSizeLabel: string;
  approxBytes: number;
  cdnHost: string;
  matchSubstrings: readonly string[];
}

export const LOCAL_MODEL_SPECS: Record<LocalModelId, LocalModelSpec> = {
  florence2: {
    id: 'florence2',
    label: 'Scene & Object Vision Model',
    usedBy: 'Image to Prompt (auto-describe scene)',
    approxSizeLabel: '~240 MB',
    approxBytes: 240 * 1024 * 1024,
    cdnHost: 'huggingface.co',
    matchSubstrings: ['florence-2-base-ft', 'Florence-2-base-ft'],
  },
  'tesseract-eng': {
    id: 'tesseract-eng',
    label: 'Printed Text Reader (English OCR)',
    usedBy: 'Copy Text from Photo & Include Text in Prompt',
    approxSizeLabel: '~15 MB',
    approxBytes: 15 * 1024 * 1024,
    cdnHost: 'cdn.jsdelivr.net',
    matchSubstrings: ['eng.traineddata', '@tesseract.js-data/eng'],
  },
  'tesseract-hin': {
    id: 'tesseract-hin',
    label: 'Printed Text Reader (Hindi OCR)',
    usedBy: 'Copy Text from Photo (Devanagari)',
    approxSizeLabel: '~12 MB',
    approxBytes: 12 * 1024 * 1024,
    cdnHost: 'cdn.jsdelivr.net',
    matchSubstrings: ['hin.traineddata', '@tesseract.js-data/hin'],
  },
  'tesseract-ben': {
    id: 'tesseract-ben',
    label: 'Printed Text Reader (Bengali OCR)',
    usedBy: 'Copy Text from Photo (Bengali)',
    approxSizeLabel: '~12 MB',
    approxBytes: 12 * 1024 * 1024,
    cdnHost: 'cdn.jsdelivr.net',
    matchSubstrings: ['ben.traineddata', '@tesseract.js-data/ben'],
  },
};

export type CachedModelStatus = 'cached' | 'not-downloaded' | 'unknown';

export interface CachedModelSnapshot {
  spec: LocalModelSpec;
  status: CachedModelStatus;
  cachedBytes: number;
  entryCount: number;
}

const CONSENT_STORAGE_KEY = 'squeeze-model-consent-v1';
const READY_STORAGE_KEY = 'squeeze-model-ready-v1';
const TRANSFORMERS_CACHE_NAME = 'transformers-cache';
const TESSERACT_IDB_NAME = 'keyval-store';
const TESSERACT_STORE_NAME = 'keyval';

export interface NetworkConnectionLike {
  saveData?: boolean;
  effectiveType?: string;
}

export function isMeteredConnection(conn?: NetworkConnectionLike | null): boolean {
  const target =
    conn !== undefined
      ? conn
      : typeof navigator !== 'undefined'
        ? ((navigator as Navigator & { connection?: NetworkConnectionLike }).connection ?? null)
        : null;
  if (!target) return false;
  if (target.saveData === true) return true;
  const eff = (target.effectiveType || '').toLowerCase();
  return eff === 'slow-2g' || eff === '2g' || eff === '3g';
}

function readJsonRecord(key: string): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeJsonRecord(key: string, value: Record<string, number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function hasModelConsent(id: LocalModelId): boolean {
  const rec = readJsonRecord(CONSENT_STORAGE_KEY);
  return typeof rec[id] === 'number' && rec[id] > 0;
}

export function grantModelConsent(id: LocalModelId): void {
  const rec = readJsonRecord(CONSENT_STORAGE_KEY);
  rec[id] = Date.now();
  writeJsonRecord(CONSENT_STORAGE_KEY, rec);
}

export function revokeModelConsent(id: LocalModelId): void {
  const rec = readJsonRecord(CONSENT_STORAGE_KEY);
  delete rec[id];
  writeJsonRecord(CONSENT_STORAGE_KEY, rec);
}

export function markModelReady(id: LocalModelId, bytes?: number): void {
  const rec = readJsonRecord(READY_STORAGE_KEY);
  rec[id] = bytes && bytes > 0 ? bytes : Date.now();
  writeJsonRecord(READY_STORAGE_KEY, rec);
  grantModelConsent(id);
}

function clearModelReady(id: LocalModelId): void {
  const rec = readJsonRecord(READY_STORAGE_KEY);
  delete rec[id];
  writeJsonRecord(READY_STORAGE_KEY, rec);
}

export function urlMatchesModel(url: string, id: LocalModelId): boolean {
  const lower = url.toLowerCase();
  return LOCAL_MODEL_SPECS[id].matchSubstrings.some((needle) =>
    lower.includes(needle.toLowerCase())
  );
}

async function inspectTransformersCache(
  id: LocalModelId
): Promise<{ entryCount: number; cachedBytes: number }> {
  if (typeof caches === 'undefined') return { entryCount: 0, cachedBytes: 0 };
  try {
    const cacheNames = await caches.keys();
    if (!cacheNames.includes(TRANSFORMERS_CACHE_NAME)) {
      return { entryCount: 0, cachedBytes: 0 };
    }
    const cache = await caches.open(TRANSFORMERS_CACHE_NAME);
    const requests = await cache.keys();
    let entryCount = 0;
    let cachedBytes = 0;

    for (const req of requests) {
      if (!urlMatchesModel(req.url, id)) continue;
      entryCount += 1;
      const resp = await cache.match(req);
      if (resp) {
        const headerLen = Number(resp.headers.get('content-length') || '0');
        if (headerLen > 0) {
          cachedBytes += headerLen;
        } else {
          try {
            const buf = await resp.clone().arrayBuffer();
            cachedBytes += buf.byteLength;
          } catch {
            // Ignore opaque response size read error
          }
        }
      }
    }
    return { entryCount, cachedBytes };
  } catch {
    return { entryCount: 0, cachedBytes: 0 };
  }
}

async function inspectIdbKeyvalModel(
  id: LocalModelId
): Promise<{ entryCount: number; cachedBytes: number }> {
  if (typeof indexedDB === 'undefined') return { entryCount: 0, cachedBytes: 0 };
  return new Promise((resolve) => {
    try {
      const openReq = indexedDB.open(TESSERACT_IDB_NAME);
      let abortedForNewDb = false;

      openReq.onupgradeneeded = () => {
        abortedForNewDb = true;
        openReq.transaction?.abort();
      };

      openReq.onerror = () => resolve({ entryCount: 0, cachedBytes: 0 });

      openReq.onsuccess = () => {
        const db = openReq.result;
        if (abortedForNewDb || !db.objectStoreNames.contains(TESSERACT_STORE_NAME)) {
          db.close();
          resolve({ entryCount: 0, cachedBytes: 0 });
          return;
        }
        try {
          const tx = db.transaction(TESSERACT_STORE_NAME, 'readonly');
          const store = tx.objectStore(TESSERACT_STORE_NAME);
          const cursorReq = store.openCursor();
          let entryCount = 0;
          let cachedBytes = 0;

          cursorReq.onsuccess = () => {
            const cursor = cursorReq.result;
            if (!cursor) {
              db.close();
              resolve({ entryCount, cachedBytes });
              return;
            }
            const keyStr = String(cursor.key || '');
            if (urlMatchesModel(keyStr, id)) {
              entryCount += 1;
              const val = cursor.value as { byteLength?: number } | undefined;
              if (val && typeof val.byteLength === 'number') {
                cachedBytes += val.byteLength;
              }
            }
            cursor.continue();
          };
          cursorReq.onerror = () => {
            db.close();
            resolve({ entryCount: 0, cachedBytes: 0 });
          };
        } catch {
          db.close();
          resolve({ entryCount: 0, cachedBytes: 0 });
        }
      };
    } catch {
      resolve({ entryCount: 0, cachedBytes: 0 });
    }
  });
}

export async function isModelReadyLocally(id: LocalModelId): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (id === 'florence2') {
    const cacheInfo = await inspectTransformersCache(id);
    if (cacheInfo.entryCount > 0 && cacheInfo.cachedBytes > 1024 * 1024) {
      return true;
    }
    const readyRec = readJsonRecord(READY_STORAGE_KEY);
    return typeof readyRec[id] === 'number' && readyRec[id] > 0;
  }
  const idbInfo = await inspectIdbKeyvalModel(id);
  if (idbInfo.entryCount > 0 && idbInfo.cachedBytes > 100 * 1024) {
    return true;
  }
  const readyRec = readJsonRecord(READY_STORAGE_KEY);
  return typeof readyRec[id] === 'number' && readyRec[id] > 0;
}

export async function inspectCachedModels(): Promise<CachedModelSnapshot[]> {
  const readyRec = readJsonRecord(READY_STORAGE_KEY);
  const snapshots: CachedModelSnapshot[] = [];

  for (const id of [
    'florence2',
    'tesseract-eng',
    'tesseract-hin',
    'tesseract-ben',
  ] as LocalModelId[]) {
    const spec = LOCAL_MODEL_SPECS[id];
    const info =
      id === 'florence2'
        ? await inspectTransformersCache(id)
        : await inspectIdbKeyvalModel(id);

    const hasReadyFlag = typeof readyRec[id] === 'number' && readyRec[id] > 0;
    const isCached = info.entryCount > 0 || hasReadyFlag;

    snapshots.push({
      spec,
      status: isCached ? 'cached' : 'not-downloaded',
      cachedBytes:
        info.cachedBytes > 0
          ? info.cachedBytes
          : hasReadyFlag && readyRec[id] < 10_000_000_000
            ? readyRec[id]
            : 0,
      entryCount: info.entryCount,
    });
  }

  return snapshots;
}

export async function deleteCachedModel(id: LocalModelId): Promise<void> {
  if (id === 'florence2' && typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(TRANSFORMERS_CACHE_NAME);
      const requests = await cache.keys();
      await Promise.all(
        requests
          .filter((req) => urlMatchesModel(req.url, id))
          .map((req) => cache.delete(req))
      );
    } catch {
      // Ignore cache delete failure
    }
  }

  if (id.startsWith('tesseract-') && typeof indexedDB !== 'undefined') {
    await new Promise<void>((resolve) => {
      try {
        const openReq = indexedDB.open(TESSERACT_IDB_NAME);
        let abortedForNewDb = false;
        openReq.onupgradeneeded = () => {
          abortedForNewDb = true;
          openReq.transaction?.abort();
        };
        openReq.onerror = () => resolve();
        openReq.onsuccess = () => {
          const db = openReq.result;
          if (abortedForNewDb || !db.objectStoreNames.contains(TESSERACT_STORE_NAME)) {
            db.close();
            resolve();
            return;
          }
          try {
            const tx = db.transaction(TESSERACT_STORE_NAME, 'readwrite');
            const store = tx.objectStore(TESSERACT_STORE_NAME);
            const cursorReq = store.openCursor();
            cursorReq.onsuccess = () => {
              const cursor = cursorReq.result;
              if (!cursor) return;
              if (urlMatchesModel(String(cursor.key || ''), id)) {
                cursor.delete();
              }
              cursor.continue();
            };
            tx.oncomplete = () => {
              db.close();
              resolve();
            };
            tx.onerror = () => {
              db.close();
              resolve();
            };
          } catch {
            db.close();
            resolve();
          }
        };
      } catch {
        resolve();
      }
    });
  }

  clearModelReady(id);
  revokeModelConsent(id);
}
