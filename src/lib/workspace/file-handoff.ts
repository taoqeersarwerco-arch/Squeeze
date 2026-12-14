'use client';

const DB_NAME = 'squeeze-workspace-handoff';
const STORE_NAME = 'files';
const RECORD_KEY = 'pending-batch';

export type WorkspaceHandoffKind = 'pdf' | 'merge' | 'zip';

interface StoredFileEntry {
  name: string;
  type: string;
  blob: Blob;
}

interface StoredBatch {
  kind: WorkspaceHandoffKind;
  files: StoredFileEntry[];
  createdAt: number;
}

// Explicit fallback when IndexedDB hits quota or is blocked in private mode
const memoryHandoffFallback = new Map<WorkspaceHandoffKind, File[]>();

function openWorkspaceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveWorkspaceHandoff(
  files: File[],
  kind: WorkspaceHandoffKind
): Promise<{ storage: 'indexeddb' | 'memory' }> {
  try {
    const db = await openWorkspaceDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const payload: StoredBatch = {
          kind,
          files: files.map((f) => ({
            name: f.name,
            type: f.type,
            blob: f,
          })),
          createdAt: Date.now(),
        };
        store.put(payload, RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      memoryHandoffFallback.delete(kind);
      return { storage: 'indexeddb' };
    } finally {
      db.close();
    }
  } catch {
    // QuotaExceededError or private-mode IndexedDB block: preserve in memory for SPA navigation
    memoryHandoffFallback.set(kind, [...files]);
    return { storage: 'memory' };
  }
}

export async function consumeWorkspaceHandoff(
  expectedKind: WorkspaceHandoffKind
): Promise<File[] | null> {
  const memFiles = memoryHandoffFallback.get(expectedKind);
  if (memFiles && memFiles.length > 0) {
    memoryHandoffFallback.delete(expectedKind);
    return memFiles;
  }

  try {
    const db = await openWorkspaceDb();
    try {
      const record = await new Promise<StoredBatch | undefined>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(RECORD_KEY);
        req.onsuccess = () => {
          const val = req.result as StoredBatch | undefined;
          if (val && val.kind === expectedKind) {
            store.delete(RECORD_KEY);
            resolve(val);
          } else {
            resolve(undefined);
          }
        };
        req.onerror = () => reject(req.error);
      });

      if (!record || !record.files || record.files.length === 0) return null;
      if (Date.now() - record.createdAt > 10 * 60 * 1000) return null;

      return record.files.map(
        (entry) =>
          new File([entry.blob], entry.name, {
            type: entry.type || entry.blob.type,
          })
      );
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}
