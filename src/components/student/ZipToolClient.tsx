'use client';

import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, FolderOpen, Loader2, Plus, Trash2 } from 'lucide-react';
import { AnimatedTabs } from '@/components/ui/AnimatedTabs';
import { StudentToolLayout } from '@/components/student/StudentToolLayout';
import { formatBytes } from '@/lib/engine';
import { useWorkspaceHandoff } from '@/lib/workspace/useWorkspaceHandoff';

interface UnpackedEntry {
  name: string;
  size: number;
  url: string;
}

export function ZipToolClient() {
  const [mode, setMode] = useState<'pack' | 'unpack'>('pack');
  const [packFiles, setPackFiles] = useState<File[]>([]);
  const [zipName, setZipName] = useState('assignment-bundle');
  const [busy, setBusy] = useState(false);
  const [packedResult, setPackedResult] = useState<{
    url: string;
    name: string;
    size: number;
  } | null>(null);

  const [zipEntries, setZipEntries] = useState<UnpackedEntry[]>([]);
  const [sourceZipName, setSourceZipName] = useState('');
  const [error, setError] = useState('');

  const packInputRef = useRef<HTMLInputElement>(null);
  const unpackInputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const trackUrl = (url: string) => {
    urlsRef.current.push(url);
    return url;
  };

  const handlePackZip = async () => {
    if (packFiles.length === 0 || busy) return;
    setError('');
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const f of packFiles) {
        zip.file(f.name, f);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = trackUrl(URL.createObjectURL(blob));
      const cleanName = zipName.trim().replace(/\.zip$/i, '') || 'student-files';
      setPackedResult({
        url,
        name: `${cleanName}.zip`,
        size: blob.size,
      });
    } catch {
      setError('Could not create ZIP archive from those files.');
    } finally {
      setBusy(false);
    }
  };

  const handleInspectZip = async (file: File) => {
    setError('');
    setBusy(true);
    setZipEntries([]);
    setSourceZipName(file.name);
    try {
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const out: UnpackedEntry[] = [];
      for (const [path, entry] of Object.entries(zip.files)) {
        if (entry.dir) continue;
        const blob = await entry.async('blob');
        out.push({
          name: path,
          size: blob.size,
          url: trackUrl(URL.createObjectURL(blob)),
        });
      }
      setZipEntries(out);
    } catch {
      setError('Could not read that ZIP file. Make sure it is a valid, unlocked .zip archive.');
    } finally {
      setBusy(false);
    }
  };

  useWorkspaceHandoff('zip', (files) => {
    if (files[0]) {
      setMode('unpack');
      handleInspectZip(files[0]);
    }
  });

  return (
    <StudentToolLayout
      currentPath="/tools/zip"
      title="Zip Folder Maker"
      subtitle="Bundle multiple assignment files into one tidy ZIP download—or inspect and pull files out of any ZIP safely in your browser."
      quickSummaryTitle="Create or open .zip folders without extra apps"
      quickSummaryBody="Drop files to bundle everything into a single .zip archive for Canvas/Moodle uploads, or open a downloaded .zip to grab just the files you need."
      specsHeading="Zip Folder Maker at a glance"
      specs={[
        { label: 'Two modes', value: 'Pack multiple files into ZIP, or Open & inspect ZIP contents' },
        { label: 'Safety', value: 'Inspect every file name before saving · Zero server uploads', highlight: true },
      ]}
      faqs={[
        {
          question: 'Can I bundle code, PDFs, and photos together in one ZIP?',
          answer: 'Yes—any file types can be packed together cleanly into one download.',
        },
        {
          question: 'Why inspect a ZIP here before saving?',
          answer: 'You can see every file inside a downloaded ZIP safely in your browser and save only the specific file you need.',
        },
      ]}
    >
      <div className="space-y-5">
        <AnimatedTabs
          ariaLabel="ZIP action"
          value={mode}
          onChange={(id) => {
            setError('');
            setMode(id as 'pack' | 'unpack');
          }}
          items={[
            { id: 'pack', label: 'Pack into ZIP' },
            { id: 'unpack', label: 'Open / Inspect ZIP' },
          ]}
        />

        {mode === 'pack' ? (
          <div className="studio-tray tab-panel-enter">
            <div className="studio-card p-6 space-y-5">
              <input
                ref={packInputRef}
                type="file"
                multiple
                onChange={(e) => {
                  if (e.target.files) {
                    setPackFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
                    setPackedResult(null);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label htmlFor="zip-name" className="text-[12px] font-semibold text-ink">
                    Archive name:
                  </label>
                  <input
                    id="zip-name"
                    type="text"
                    value={zipName}
                    onChange={(e) => setZipName(e.target.value)}
                    className="h-9 px-3 rounded-lg bg-surface border border-edge text-[13px] font-mono text-ink"
                  />
                  <span className="text-[12px] font-mono text-ink-subtle">.zip</span>
                </div>

                <button
                  type="button"
                  onClick={() => packInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-surface-strong border border-edge text-[12px] font-semibold text-ink"
                >
                  <Plus className="w-3.5 h-3.5 text-primary" />
                  <span>Choose Files</span>
                </button>
              </div>

              {packFiles.length === 0 ? (
                <div className="studio-tile p-8 text-center text-[13px] text-ink-muted">
                  Pick multiple files (essays, PDFs, code, photos) to bundle them into one ZIP download.
                </div>
              ) : (
                <div className="space-y-2">
                  {packFiles.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="studio-tile px-4 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                    >
                      <span className="font-medium text-ink truncate">{f.name}</span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono text-[11px] text-ink-muted">
                          {formatBytes(f.size)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPackFiles((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${f.name}`}
                          className="text-ink-muted hover:text-[var(--danger)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {packFiles.length > 0 && (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPackFiles([]);
                      setPackedResult(null);
                    }}
                    className="text-[12px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Clear files
                  </button>
                  <button
                    type="button"
                    onClick={handlePackZip}
                    disabled={busy}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold"
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
                    <span>{busy ? 'Creating ZIP...' : 'Create ZIP File'}</span>
                  </button>
                </div>
              )}

              {packedResult && (
                <div className="studio-tile p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-bold text-ink">{packedResult.name}</p>
                    <p className="text-[11px] font-mono text-ink-muted">
                      {formatBytes(packedResult.size)}
                    </p>
                  </div>
                  <a
                    href={packedResult.url}
                    download={packedResult.name}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-primary text-primary-foreground text-[12px] font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download ZIP</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="studio-tray tab-panel-enter">
            <div className="studio-card p-6 space-y-5">
              <input
                ref={unpackInputRef}
                type="file"
                accept=".zip,application/zip"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleInspectZip(f);
                  e.target.value = '';
                }}
                className="hidden"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[14px] font-bold text-ink">
                    {sourceZipName || 'Pick a .zip archive to view its contents'}
                  </p>
                  {zipEntries.length > 0 && (
                    <p className="text-[12px] text-ink-muted">
                      {zipEntries.length} {zipEntries.length === 1 ? 'file' : 'files'} inside
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => unpackInputRef.current?.click()}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>{sourceZipName ? 'Open another ZIP' : 'Choose .zip File'}</span>
                </button>
              </div>

              {busy ? (
                <div className="studio-tile p-8 text-center text-[13px] text-ink-muted flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>Reading archive...</span>
                </div>
              ) : (
                zipEntries.length > 0 && (
                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {zipEntries.map((entry) => {
                      const shortName = entry.name.split('/').pop() || entry.name;
                      return (
                        <div
                          key={entry.name}
                          className="studio-tile px-4 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-ink truncate">{entry.name}</p>
                            <p className="text-[11px] font-mono text-ink-muted">
                              {formatBytes(entry.size)}
                            </p>
                          </div>
                          <a
                            href={entry.url}
                            download={shortName}
                            className="shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-soft text-primary text-[12px] font-semibold hover:bg-primary hover:text-primary-foreground transition-colors"
                          >
                            <Download className="w-3 h-3" />
                            <span>Save</span>
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="studio-card p-4 border-[var(--danger-border)] bg-[var(--danger-soft)] text-[13px] text-ink">
            {error}
          </div>
        )}
      </div>
    </StudentToolLayout>
  );
}
