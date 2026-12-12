'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Plus, ArrowUpRight } from 'lucide-react';
import { FORMATS } from '@/lib/constants';
import { SupportedFormat } from '@/lib/types';
import { useMotionPhysics } from './motion/SmoothScrollProvider';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  hasItems: boolean;
  presetTargetFormat?: SupportedFormat;
}

export function DropZone({ onFilesSelected, hasItems, presetTargetFormat }: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const frontSheetRef = useRef<HTMLDivElement>(null);
  const backSheetRef = useRef<HTMLDivElement>(null);
  const motion = useMotionPhysics();

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData?.files && e.clipboardData.files.length > 0) {
        onFilesSelected(Array.from(e.clipboardData.files));
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onFilesSelected]);

  const setDragState = (active: boolean) => {
    setIsDragOver(active);
    motion?.setDraggingFile(active);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setDragState(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragState(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragState(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(Array.from(e.dataTransfer.files));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (motion?.physicsRef.current.reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;

    if (frontSheetRef.current) {
      frontSheetRef.current.style.transform = `translate3d(${nx * 14}px, ${ny * 10}px, 0) rotate(${2 + nx * 3}deg)`;
    }
    if (backSheetRef.current) {
      backSheetRef.current.style.transform = `translate3d(${-nx * 9}px, ${4 - ny * 6}px, 0) rotate(${-6 - nx * 2.5}deg)`;
    }
  };

  const handleStagePointerLeave = () => {
    if (frontSheetRef.current) {
      frontSheetRef.current.style.transform = '';
    }
    if (backSheetRef.current) {
      backSheetRef.current.style.transform = '';
    }
  };

  // Compact add-more strip when items already exist
  if (hasItems) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`group relative flex items-center justify-between gap-4 p-2.5 rounded-xl border backdrop-blur-xl transition-all duration-200 cursor-pointer ${
          isDragOver
            ? 'border-primary bg-primary-soft'
            : 'border-edge bg-[var(--glass-surface)] hover:border-edge-strong hover:bg-surface-hover'
        }`}
        style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow)' }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.ico,.svg,image/*"
          className="hidden"
          onChange={handleChange}
        />
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-edge bg-surface-raised text-ink-muted group-hover:text-primary group-hover:border-primary-border transition-colors">
            <Plus className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-medium text-ink">Add more images</p>
            <p className="text-xs text-ink-muted">Drop files or paste from clipboard</p>
          </div>
        </div>

        <button
          type="button"
          className="mr-1 inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground pl-3.5 pr-1.5 py-1.5 text-xs font-semibold hover:bg-primary-hover transition-all"
        >
          <span>Browse</span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/15">
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </button>
      </div>
    );
  }

  // Full Lively Studio Double-Bezel Stage
  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      onClick={() => inputRef.current?.click()}
      className={`group relative rounded-[1.85rem] p-1.5 border transition-all duration-300 cursor-pointer ${
        isDragOver
          ? 'border-primary bg-primary-soft scale-[1.01]'
          : 'border-primary-border/65 bg-surface/65 hover:border-primary/50'
      }`}
      style={{ boxShadow: '0 24px 60px -24px rgba(232, 155, 60, 0.20)' }}
    >
      {/* Inner Machined Core */}
      <div
        className={`relative flex flex-col justify-between gap-6 p-6 sm:p-8 rounded-[calc(1.85rem_-_0.375rem)] border overflow-hidden transition-all duration-300 ${
          isDragOver ? 'border-primary-border' : 'border-edge-strong'
        }`}
        style={{
          background:
            'radial-gradient(circle at 76% 20%, rgba(232, 155, 60, 0.14), transparent 56%), var(--surface)',
          boxShadow: 'var(--glass-inset)',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.ico,.svg,image/*"
          className="hidden"
          onChange={handleChange}
        />

        {/* Tactile Paper-on-Graphite Document Visual */}
        <div className="relative flex items-center justify-center py-4 sm:py-6 select-none">
          {/* Back Paper Sheet */}
          <div
            ref={backSheetRef}
            className="w-36 sm:w-44 rounded-xl p-3 border shadow-lg -rotate-6 -mr-7 translate-y-1 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{
              backgroundColor: 'var(--paper-back)',
              borderColor: 'var(--paper-border)',
              color: 'var(--paper-ink)',
            }}
          >
            <div className="flex items-center justify-between font-mono text-[11px] font-bold opacity-75">
              <span>ASSETS</span>
              <span>BATCH</span>
            </div>
            <div className="mt-2.5 space-y-1.5">
              <div className="h-1.5 w-4/5 rounded bg-black/15" />
              <div className="h-1.5 w-3/5 rounded bg-black/10" />
              <div className="grid grid-cols-2 gap-1.5 pt-1.5">
                <div className="h-6 rounded border border-black/10 bg-white/50" />
                <div className="h-6 rounded border border-black/10 bg-white/50" />
              </div>
            </div>
          </div>

          {/* Front Crisp Ivory Paper Sheet */}
          <div
            ref={frontSheetRef}
            className="relative z-10 w-44 sm:w-52 rounded-xl p-3.5 border shadow-2xl rotate-2 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{
              backgroundColor: 'var(--paper-front)',
              borderColor: 'var(--paper-border)',
              color: 'var(--paper-ink)',
            }}
          >
            <div className="flex items-center justify-between font-mono text-[11px] font-bold">
              <span className="px-1.5 py-0.5 rounded bg-primary text-primary-foreground uppercase">
                {presetTargetFormat || 'WEBP'}
              </span>
              <span className="tabular-nums text-[#4E6B2E]">SSIM 98.4%</span>
            </div>
            <p className="mt-2.5 text-xs font-bold truncate">
              {presetTargetFormat ? `output-preview.${presetTargetFormat}` : 'scan-notes-hq.webp'}
            </p>
            <p className="text-[11px] font-mono tabular-nums opacity-65">2.4 MB &rarr; 210 KB</p>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-black/10 overflow-hidden">
              <div className="h-full w-4/5 rounded-full bg-[#6E9145]" />
            </div>
          </div>
        </div>

        {/* Stage Action Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-edge">
          <div className="space-y-1 text-left">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-ink">
              {presetTargetFormat
                ? `Drop files to convert to ${presetTargetFormat.toUpperCase()}`
                : 'Drop images or paste with Ctrl+V'}
            </h2>
            <p className="text-xs text-ink-muted">
              100% private in-browser execution &bull; Zero server uploads
            </p>
          </div>

          {/* Button-in-Button CTA */}
          <div className="inline-flex items-center justify-between sm:justify-start gap-2.5 rounded-full bg-primary text-primary-foreground pl-5 pr-1.5 py-2 text-xs sm:text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(232,155,60,0.5)] group-hover:bg-primary-hover transition-all duration-200 flex-shrink-0">
            <span>Select Files</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/15 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>

        {/* Supported Formats Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {Object.values(FORMATS).map((fmt) => (
              <span
                key={fmt.id}
                className="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-medium text-ink-muted bg-surface-raised border border-edge"
              >
                {fmt.id.toUpperCase()}
              </span>
            ))}
          </div>
          <span className="font-mono text-[11px] text-ink-subtle hidden md:inline">
            PDF Studio + Student Kit &rarr; Phase 4
          </span>
        </div>
      </div>
    </div>
  );
}
