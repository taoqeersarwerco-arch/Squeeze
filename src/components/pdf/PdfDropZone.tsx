'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, FileText, Plus, ShieldCheck } from 'lucide-react';

interface PdfDropZoneProps {
  onFilesSelected: (files: File[]) => void;
  multiple?: boolean;
  acceptImages?: boolean;
  compact?: boolean;
  title?: string;
  subtitle?: string;
}

export function PdfDropZone({
  onFilesSelected,
  multiple = false,
  acceptImages = false,
  compact = false,
  title,
  subtitle,
}: PdfDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [rejectedFiles, setRejectedFiles] = useState<string[]>([]);

  const acceptAttr = acceptImages
    ? '.pdf,application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif'
    : '.pdf,application/pdf';

  const filterAccepted = useCallback(
    (list: FileList | File[]): { valid: File[]; rejected: string[] } => {
      const arr = Array.from(list);
      const valid: File[] = [];
      const rejected: string[] = [];

      for (const file of arr) {
        const name = file.name.toLowerCase();
        const type = file.type.toLowerCase();
        const isPdf = type === 'application/pdf' || name.endsWith('.pdf');
        const isImg =
          acceptImages &&
          (type.startsWith('image/') ||
            type === 'application/octet-stream' ||
            /\.(jpe?g|png|webp|heic|heif|avif)$/i.test(name));
        if (isPdf || isImg) {
          valid.push(file);
        } else {
          rejected.push(
            `${file.name} (${acceptImages ? 'needs PDF or photo' : 'needs .pdf file'})`
          );
        }
      }
      return { valid, rejected };
    },
    [acceptImages]
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      if (!e.clipboardData?.files?.length) return;
      const { valid, rejected } = filterAccepted(e.clipboardData.files);
      setRejectedFiles(rejected);
      if (valid.length > 0) {
        e.preventDefault();
        onFilesSelected(multiple ? valid : [valid[0]]);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [filterAccepted, multiple, onFilesSelected]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const { valid, rejected } = filterAccepted(e.dataTransfer.files);
    setRejectedFiles(rejected);
    if (valid.length > 0) {
      onFilesSelected(multiple ? valid : [valid[0]]);
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const { valid, rejected } = filterAccepted(e.target.files);
    setRejectedFiles(rejected);
    if (valid.length > 0) {
      onFilesSelected(multiple ? valid : [valid[0]]);
    }
    e.target.value = '';
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isDragging) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
      }}
      onDrop={handleDrop}
      onClick={compact ? openPicker : undefined}
      role={compact ? 'button' : undefined}
      tabIndex={compact ? 0 : undefined}
      onKeyDown={
        compact
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openPicker();
              }
            }
          : undefined
      }
      className={`studio-tray transition-all duration-200 select-none ${
        compact ? 'cursor-pointer' : ''
      } ${isDragging ? 'ring-2 ring-primary/60 scale-[1.004]' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        aria-label={title || 'Select PDF file'}
        multiple={multiple}
        accept={acceptAttr}
        onChange={handleInput}
        className="sr-only"
      />

      {rejectedFiles.length > 0 && (
        <div
          role="alert"
          className="mb-3 rounded-[var(--radius-inner)] bg-[var(--danger-soft)] border border-[var(--danger-border)] px-3.5 py-2.5 text-[12px] text-ink space-y-1"
        >
          <p className="font-semibold">Some files could not be opened here:</p>
          {rejectedFiles.map((msg) => (
            <p key={msg} className="font-mono text-[11px] text-ink-muted truncate">
              {msg}
            </p>
          ))}
        </div>
      )}

      {compact ? (
        <div className="studio-card px-5 py-4 flex items-center justify-between gap-4 hover:border-edge-strong transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center text-primary shrink-0">
              <Plus className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-ink truncate">
                {title || 'Add more files'}
              </p>
              <p className="text-[11px] text-ink-muted truncate">
                {subtitle || (acceptImages ? 'PDFs, JPG, PNG, WebP, or HEIC' : 'Drop another PDF here')}
              </p>
            </div>
          </div>
          <span className="shrink-0 px-3.5 py-1.5 rounded-full bg-primary text-primary-foreground text-[12px] font-semibold">
            Add
          </span>
        </div>
      ) : (
        <div className="studio-card p-7 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center mx-auto text-primary">
            <FileText className="w-6 h-6" />
          </div>

          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg sm:text-xl font-bold text-ink tracking-tight">
              {isDragging
                ? 'Let go to open your files'
                : title || (multiple ? 'Drop your PDF files here' : 'Drop your PDF file here')}
            </h2>
            <p className="text-[13px] text-ink-muted">
              {subtitle ||
                (acceptImages
                  ? 'Supports PDF documents plus JPG, PNG, WebP, and HEIC/AVIF photos.'
                  : 'Pick any PDF from your computer or phone to get started.')}
            </p>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={openPicker}
              className="inline-flex items-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold active:scale-[0.98] transition-colors shadow-md"
            >
              <span>{multiple ? 'Choose Files' : 'Choose PDF'}</span>
              <span className="w-7 h-7 rounded-full bg-black/15 flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </button>

            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-subtle">
              <ShieldCheck className="w-3.5 h-3.5 text-accent" />
              <span>Processed privately on your device · Never uploaded</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
