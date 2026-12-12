'use client';

import React, { useState } from 'react';
import { ConversionSettings, CompressionGoal, SupportedFormat } from '@/lib/types';
import { FORMATS } from '@/lib/constants';
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react';

interface GlobalSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ConversionSettings;
  onUpdateSettings: (newSettings: ConversionSettings) => void;
  onReapply: (customSettings?: ConversionSettings) => void;
  onResetDefaults?: () => void;
  hasItems: boolean;
}

export function GlobalSettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onReapply,
  onResetDefaults,
  hasItems,
}: GlobalSettingsModalProps) {
  const [showMore, setShowMore] = useState(false);

  if (!isOpen) return null;

  const formats: SupportedFormat[] = ['jpg', 'png', 'webp', 'ico', 'svg'];

  const handleGoalChange = (goal: CompressionGoal) => {
    onUpdateSettings({
      ...settings,
      goal,
      targetQuality:
        goal === 'lossless' ? 1.0 : goal === 'quality' ? 0.88 : 0.76,
    });
  };

  const handleSave = () => {
    if (hasItems) {
      onReapply(settings);
    }
    onClose();
  };

  const qualityPct = Math.round(settings.targetQuality * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--backdrop-scrim)] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Conversion Options"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg studio-tray bg-surface-strong shadow-2xl tab-panel-enter max-h-[90vh] overflow-y-auto">
        <div className="studio-card p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-edge pb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-[var(--radius-inner)] bg-primary-soft border border-primary-border flex items-center justify-center text-primary">
                <SlidersHorizontal className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-[17px] font-bold text-ink">File Options</h2>
                <p className="text-[12px] text-ink-muted">
                  Pick your output type, size balance, or resize dimensions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close options"
              className="w-8 h-8 rounded-full bg-surface hover:bg-surface-strong flex items-center justify-center text-ink-muted hover:text-ink active:scale-[0.97]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Save Format */}
          <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-ink">
              Save images as
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {formats.map((fmt) => {
                const active = settings.targetFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, targetFormat: fmt })
                    }
                    className={`py-2 rounded-[var(--radius-inner)] text-[12px] font-bold uppercase transition-colors active:scale-[0.98] ${
                      active
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-surface hover:bg-surface-strong border border-edge text-ink-muted hover:text-ink'
                    }`}
                  >
                    {FORMATS[fmt].name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Priority Mode */}
          <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-ink">
              What matters most?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'size' as const, label: 'Smallest File', hint: 'Best for upload limits' },
                { id: 'quality' as const, label: 'Balanced', hint: 'Clear & compact' },
                { id: 'lossless' as const, label: 'Full Detail', hint: 'Exact crisp look' },
              ].map((opt) => {
                const active = settings.goal === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleGoalChange(opt.id)}
                    className={`p-3 rounded-[var(--radius-inner)] text-left transition-colors active:scale-[0.98] ${
                      active
                        ? 'bg-primary-soft border border-primary text-ink'
                        : 'bg-surface border border-edge text-ink-muted hover:text-ink'
                    }`}
                  >
                    <p className="text-[12px] font-bold text-ink">{opt.label}</p>
                    <p className="text-[11px] text-ink-muted mt-0.5">{opt.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Picture Clarity Slider */}
          {settings.goal !== 'lossless' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <label htmlFor="quality-slider" className="font-semibold text-ink">
                  Picture clarity
                </label>
                <span className="font-mono font-bold text-primary">{qualityPct}%</span>
              </div>
              <input
                id="quality-slider"
                type="range"
                min={35}
                max={98}
                step={1}
                value={qualityPct}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    targetQuality: Number(e.target.value) / 100,
                  })
                }
              />
              <div className="flex justify-between text-[11px] text-ink-subtle">
                <span>Much smaller file</span>
                <span>Sharper details</span>
              </div>
            </div>
          )}

          {/* Optional Extra Controls */}
          <div className="border-t border-edge pt-4 space-y-4">
            <button
              type="button"
              onClick={() => setShowMore((s) => !s)}
              className="w-full flex items-center justify-between text-[13px] font-semibold text-ink-muted hover:text-ink"
            >
              <span>More options (resize, background color, filenames)</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  showMore ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showMore && (
              <div className="space-y-4 pt-1 tab-panel-enter">
                <div className="space-y-1.5">
                  <label htmlFor="resize-edge" className="block text-[12px] font-semibold text-ink">
                    Shrink oversized photos to fit
                  </label>
                  <select
                    id="resize-edge"
                    value={settings.maxEdge}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, maxEdge: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 rounded-[var(--radius-inner)] bg-surface border border-edge text-[13px] text-ink focus:outline-none focus:border-primary/60"
                  >
                    <option value={0}>Keep original width &amp; height</option>
                    <option value={2560}>Large display (up to 2560px)</option>
                    <option value={1920}>Full HD / slides (up to 1920px)</option>
                    <option value={1280}>Docs &amp; web upload (up to 1280px)</option>
                    <option value={800}>Small / ID portals (up to 800px)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <label htmlFor="matte-color" className="block text-[12px] font-semibold text-ink">
                      Fill clear backgrounds with (for JPG)
                    </label>
                    <p className="text-[11px] text-ink-muted">
                      JPG cannot stay transparent, so clear areas use this color.
                    </p>
                  </div>
                  <input
                    id="matte-color"
                    type="color"
                    value={settings.matteColor}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, matteColor: e.target.value })
                    }
                    className="w-10 h-9 rounded-lg border border-edge bg-surface cursor-pointer shrink-0"
                  />
                </div>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <span className="block text-[12px] font-semibold text-ink">
                      Clean up filenames
                    </span>
                    <span className="block text-[11px] text-ink-muted">
                      Replaces spaces with dashes so links &amp; portals accept files cleanly.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.slugifyNames}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, slugifyNames: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--primary)]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-edge">
            {onResetDefaults ? (
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ink-muted hover:text-ink"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset defaults</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold active:scale-[0.98] transition-colors shadow-sm"
            >
              {hasItems ? 'Apply to current files' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
