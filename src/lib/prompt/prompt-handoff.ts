'use client';

const DB_NAME = 'squeeze-prompt-handoff';
const STORE_NAME = 'pending';
const RECORD_KEY = 'latest';

interface HandoffPayload {
  blob: Blob;
  fileName: string;
  createdAt: number;
}

function openDb(): Promise<IDBDatabase> {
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

export async function savePromptHandoff(blob: Blob, fileName: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const payload: HandoffPayload = {
        blob,
        fileName,
        createdAt: Date.now(),
      };
      store.put(payload, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function consumePromptHandoff(): Promise<{
  file: File;
} | null> {
  const db = await openDb();
  try {
    const record = await new Promise<HandoffPayload | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(RECORD_KEY);
      getReq.onsuccess = () => {
        const value = getReq.result as HandoffPayload | undefined;
        if (value) {
          store.delete(RECORD_KEY);
        }
        resolve(value);
      };
      getReq.onerror = () => reject(getReq.error);
    });

    if (!record || !record.blob) return null;
    // Ignore stale handoffs older than 10 minutes
    if (Date.now() - record.createdAt > 10 * 60 * 1000) return null;

    const file = new File([record.blob], record.fileName, {
      type: record.blob.type || 'image/png',
    });
    return { file };
  } catch {
    return null;
  } finally {
    db.close();
  }
}
