'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Plus, ShieldCheck } from 'lucide-react';
import { FORMATS } from '@/lib/constants';
import { SupportedFormat } from '@/lib/types';
import { useMotionPhysics } from './motion/SmoothScrollProvider';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  hasItems: boolean;
  presetTargetFormat?: SupportedFormat;
  acceptAllFiles?: boolean;
}

export function DropZone({
  onFilesSelected,
  hasItems,
  presetTargetFormat,
  acceptAllFiles = false,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frontSheetRef = useRef<HTMLDivElement>(null);
  const backSheetRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [rejectedFiles, setRejectedFiles] = useState<string[]>([]);
  const motion = useMotionPhysics();

  const validateAndDispatch = useCallback(
    (incoming: File[]) => {
      const accepted: File[] = [];
      const rejected: string[] = [];
      const allowedExt = /\.(jpe?g|png|webp|ico|svg|heic|heif|avif|pdf|zip)$/i;

      for (const file of incoming) {
        const t = file.type.toLowerCase();
        const n = file.name.toLowerCase();
        const isSupportedImage =
          t.startsWith('image/') || /\.(jpe?g|png|webp|ico|svg|heic|heif|avif)$/i.test(n);
        const isExtra =
          acceptAllFiles &&
          (t === 'application/pdf' || t === 'application/zip' || allowedExt.test(n));

        if (isSupportedImage || isExtra || t === 'application/octet-stream') {
          accepted.push(file);
        } else {
          rejected.push(
            `${file.name} (${file.type || 'unknown file type'} — unsupported)`
          );
        }
      }

      setRejectedFiles(rejected);
      if (accepted.length > 0) {
        onFilesSelected(accepted);
      }
    },
    [acceptAllFiles, onFilesSelected]
  );

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (!e.clipboardData) return;
      const items = e.clipboardData.items;
      const pastedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault();
        validateAndDispatch(pastedFiles);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [validateAndDispatch]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
      motion?.setDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    motion?.setDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    motion?.setDraggingFile(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndDispatch(Array.from(e.dataTransfer.files));
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const stage = stageRef.current;
    if (!stage) return;

    const rect = stage.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;

    if (frontSheetRef.current) {
      frontSheetRef.current.style.transform = `translate3d(${nx * 7}px, ${ny * 5}px, 0)`;
    }
    if (backSheetRef.current) {
      backSheetRef.current.style.transform = `translate3d(${-nx * 5}px, ${-ny * 4}px, 0)`;
    }
  };

  const handlePointerLeave = () => {
    if (frontSheetRef.current) {
      frontSheetRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (backSheetRef.current) {
      backSheetRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndDispatch(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const openPicker = () => {
    inputRef.current?.click();
  };

  const targetName = presetTargetFormat ? FORMATS[presetTargetFormat].name : null;

  return (
    <div
      ref={stageRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={hasItems ? openPicker : undefined}
      role={hasItems ? 'button' : undefined}
      tabIndex={hasItems ? 0 : undefined}
      onKeyDown={
        hasItems
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openPicker();
              }
            }
          : undefined
      }
      className={`studio-tray transition-all duration-200 select-none ${
        hasItems ? 'cursor-pointer' : ''
      } ${isDragging ? 'ring-2 ring-primary/60 scale-[1.005]' : ''}`}
    >
      <input
        ref={inputRef}
        type="file"
        aria-label={acceptAllFiles ? 'Select image, PDF, or ZIP files' : 'Select image files'}
        multiple
        accept={
          acceptAllFiles
            ? 'image/*,.ico,.svg,.webp,.png,.jpg,.jpeg,.heic,.heif,.avif,.pdf,application/pdf,.zip,application/zip'
            : 'image/*,.ico,.svg,.webp,.png,.jpg,.jpeg,.heic,.heif,.avif'
        }
        onChange={handleFileInput}
        className="sr-only"
      />

      {rejectedFiles.length > 0 && (
        <div
          role="alert"
          className="mb-3 rounded-[var(--radius-inner)] bg-[var(--danger-soft)] border border-[var(--danger-border)] px-3.5 py-2.5 text-[12px] text-ink space-y-1"
        >
          <p className="font-semibold">Some files could not be added:</p>
          {rejectedFiles.map((msg) => (
            <p key={msg} className="font-mono text-[11px] text-ink-muted truncate">
              {msg}
            </p>
          ))}
        </div>
      )}

      {hasItems ? (
        <div className="studio-card px-5 py-4 flex items-center justify-between gap-4 hover:border-edge-strong transition-colors">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center shrink-0 text-primary">
              <Plus className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-bold text-ink truncate">
                {isDragging ? 'Let go to add files' : 'Add more photos or graphics'}
              </p>
              <p className="text-[12px] text-ink-muted truncate">
                Click here, drag files in, or press Ctrl+V to paste
              </p>
            </div>
          </div>
          <span className="shrink-0 px-3.5 py-1.5 rounded-full bg-primary text-primary-foreground text-[12px] font-semibold">
            Add files
          </span>
        </div>
      ) : (
        <div className="studio-card p-6 sm:p-8 flex flex-col justify-between gap-6 min-h-[300px]">
          {/* Visual Tactile Paper Stack Preview */}
          <div className="relative h-28 flex items-center justify-center">
            <div
              ref={backSheetRef}
              style={{ transition: 'transform 220ms var(--ease-out)' }}
              className="absolute w-[78%] max-w-[260px] h-20 -translate-x-4 -translate-y-2 rounded-[var(--radius-inner)] bg-[#E8E1D3] dark:bg-[#DFD7C8] border border-black/10 shadow-sm px-4 py-3 flex items-center justify-between opacity-85"
            >
              <span className="font-mono text-[11px] font-semibold text-[#545966] truncate">
                notes_scan.png
              </span>
              <span className="text-[10px] font-bold text-[#545966]">3.1 MB</span>
            </div>

            <div
              ref={frontSheetRef}
              style={{ transition: 'transform 220ms var(--ease-out)' }}
              className="relative z-10 w-[86%] max-w-[290px] rounded-[var(--radius-inner)] bg-[#F7F3EA] text-[#181A20] border border-black/10 shadow-lg px-4 py-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-mono text-[12px] font-bold truncate">
                  {targetName ? `diagram.${presetTargetFormat}` : 'campus_form_photo.webp'}
                </p>
                <p className="text-[11px] text-[#545966] mt-0.5">
                  3.1 MB → <span className="font-semibold text-[#466323]">190 KB · 94% smaller</span>
                </p>
              </div>
              <span className="shrink-0 w-7 h-7 rounded-full bg-[#C8791B]/15 text-[#C8791B] flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Action Copy & Primary Button */}
          <div className="text-center space-y-3">
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-ink tracking-tight">
                {isDragging
                  ? 'Drop your files right here'
                  : targetName
                  ? `Drop images to make ${targetName}`
                  : acceptAllFiles
                  ? "Or drop any file — we'll figure out what to do with it"
                  : 'Drop your photos or icons here'}
              </h2>
              <p className="text-[13px] text-ink-muted">
                {acceptAllFiles
                  ? 'Photos (JPG, PNG, WebP, HEIC, AVIF, SVG), PDFs & ZIPs · Paste with '
                  : 'JPG, PNG, WebP, HEIC, AVIF, SVG & Icons (.ico) · Paste screenshots with '}
                <kbd className="px-1.5 py-0.5 rounded bg-surface border border-edge font-mono text-[11px] text-ink">
                  Ctrl+V
                </kbd>
              </p>
            </div>

            <div className="pt-1 flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={openPicker}
                className="inline-flex items-center gap-2.5 pl-5 pr-2 py-2 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[14px] font-semibold shadow-md active:scale-[0.98] transition-colors"
              >
                <span>Choose Files</span>
                <span className="w-7 h-7 rounded-full bg-black/15 flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </button>

              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-subtle">
                <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                <span>Stays 100% on your device · Never uploaded</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
