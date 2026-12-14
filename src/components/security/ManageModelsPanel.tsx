'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Cpu, RefreshCw, Trash2 } from 'lucide-react';
import { formatBytes } from '@/lib/engine';
import {
  deleteCachedModel,
  inspectCachedModels,
  type CachedModelSnapshot,
  type LocalModelId,
} from '@/lib/model-cache';

export function ManageModelsPanel() {
  const [models, setModels] = useState<CachedModelSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<LocalModelId | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await inspectCachedModels();
      setModels(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    inspectCachedModels()
      .then((data) => {
        if (!cancelled) setModels(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (id: LocalModelId) => {
    setBusyId(id);
    try {
      await deleteCachedModel(id);
      await refresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-primary" />
          <h2 className="text-lg font-bold text-ink">Manage on-device models</h2>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-edge text-[11px] font-semibold text-ink-muted hover:text-ink"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <p className="text-xs text-ink-muted leading-relaxed">
        Optional AI models are stored inside this browser&apos;s own Cache Storage / IndexedDB only after you confirm their one-time download. Delete them anytime to free space.
      </p>

      <div className="space-y-2.5">
        {models.map((item) => {
          const isCached = item.status === 'cached';
          return (
            <div
              key={item.spec.id}
              className="studio-tile p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-bold text-ink">
                    {item.spec.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      isCached
                        ? 'bg-accent-soft border border-accent-border text-accent'
                        : 'bg-surface-strong border border-edge text-ink-muted'
                    }`}
                  >
                    {isCached ? 'Cached locally · works offline' : 'Not downloaded'}
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted">
                  Used by: {item.spec.usedBy} · Source:{' '}
                  <span className="font-mono text-ink">{item.spec.cdnHost}</span>
                </p>
                <p className="text-[11px] font-mono text-ink-subtle">
                  {isCached
                    ? item.cachedBytes > 0
                      ? `Stored on disk: ${formatBytes(item.cachedBytes)}`
                      : `Cached in browser storage (${item.spec.approxSizeLabel})`
                    : `Estimated one-time download: ${item.spec.approxSizeLabel}`}
                </p>
              </div>

              {isCached && (
                <button
                  type="button"
                  disabled={busyId === item.spec.id}
                  onClick={() => handleDelete(item.spec.id)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[11px] font-semibold text-ink hover:opacity-90 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{busyId === item.spec.id ? 'Removing...' : 'Delete'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
