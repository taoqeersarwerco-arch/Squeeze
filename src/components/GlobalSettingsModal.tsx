'use client';

import React from 'react';
import { ConversionSettings } from '@/lib/types';
import { FORMATS } from '@/lib/constants';
import { X, Sliders, ChevronDown } from 'lucide-react';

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
  if (!isOpen) return null;

  const update = (partial: Partial<ConversionSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] backdrop-blur-xl p-4 overflow-y-auto"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl border border-edge bg-surface-overlay backdrop-blur-2xl p-6 sm:p-7"
        style={{ boxShadow: 'var(--glass-inset), var(--glass-shadow-strong)' }}
      >
        {/* Specular edge */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-px bg-gradient-to-r from-transparent via-[var(--glass-highlight)] to-transparent rounded-full" />

        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-edge">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary-border bg-primary-soft text-primary">
              <Sliders className="h-4 w-4" />
            </div>
            <h3 className="text-base font-semibold text-ink">Settings</h3>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-subtle text-ink-subtle hover:bg-surface-hover hover:text-ink transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Settings Body */}
        <div className="space-y-5 pt-5 text-sm">
          {/* Default Target Format */}
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-2">
              Save images as
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {Object.values(FORMATS).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => update({ targetFormat: fmt.id })}
                  className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-lg border text-xs font-medium uppercase transition cursor-pointer ${
                    settings.targetFormat === fmt.id
                      ? 'border-primary bg-primary-soft text-primary font-semibold'
                      : 'border-edge bg-surface-subtle text-ink-muted hover:border-edge-strong hover:text-ink'
                  }`}
                >
                  <span>{fmt.id}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Goal Selector */}
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-2">
              Optimize for
            </label>
            <div className="grid grid-cols-2 rounded-lg bg-surface-subtle border border-edge p-1">
              <button
                type="button"
                onClick={() => update({ goal: 'quality' })}
                className={`py-2 rounded-md text-xs font-medium transition cursor-pointer ${
                  settings.goal === 'quality'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Best quality
              </button>
              <button
                type="button"
                onClick={() => update({ goal: 'size' })}
                className={`py-2 rounded-md text-xs font-medium transition cursor-pointer ${
                  settings.goal === 'size'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Smallest file
              </button>
            </div>
          </div>

          {/* Sliders depending on goal */}
          {settings.goal === 'quality' ? (
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="font-medium text-ink-muted">Quality</span>
                <span className="font-semibold text-ink tabular-nums font-mono">
                  {Math.round(settings.targetQuality * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.3"
                max="1.0"
                step="0.05"
                value={settings.targetQuality}
                onChange={(e) => update({ targetQuality: parseFloat(e.target.value) })}
                className="w-full"
              />
              <p className="text-[11px] text-ink-subtle mt-1.5">
                Higher values keep more detail but produce larger files. 85% is a good default.
              </p>
            </div>
          ) : (
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="font-medium text-ink-muted">Size reduction</span>
                <span className="font-semibold text-ink tabular-nums font-mono">
                  {settings.targetRatio}x smaller
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="25"
                step="1"
                value={settings.targetRatio}
                onChange={(e) => update({ targetRatio: parseInt(e.target.value, 10) })}
                className="w-full"
              />
              <p className="text-[11px] text-ink-subtle mt-1.5">
                Higher values make files much smaller but may reduce image sharpness.
              </p>
            </div>
          )}

          {/* Max Edge Dimensions */}
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-2">
              Maximum image size
            </label>
            <div className="relative">
              <select
                value={settings.maxEdge}
                onChange={(e) => update({ maxEdge: parseInt(e.target.value, 10) })}
                className="w-full appearance-none rounded-lg border border-edge bg-surface-input pl-3 pr-8 py-2 text-xs font-medium text-ink focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="0" className="bg-surface text-ink">Keep original size</option>
                <option value="2560" className="bg-surface text-ink">Up to 2560px (4K displays)</option>
                <option value="1920" className="bg-surface text-ink">Up to 1920px (Full HD)</option>
                <option value="1280" className="bg-surface text-ink">Up to 1280px (Web standard)</option>
                <option value="800" className="bg-surface text-ink">Up to 800px (Thumbnails)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-subtle" />
            </div>
            <p className="text-[11px] text-ink-subtle mt-1.5">
              Scales down images larger than this. Smaller images are kept as-is.
            </p>
          </div>

          {/* Matte color for transparency -> JPG */}
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-2">
              Background color for JPG
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={settings.matteColor}
                onChange={(e) => update({ matteColor: e.target.value })}
                className="h-8 w-10 rounded cursor-pointer border border-edge bg-transparent"
              />
              <span className="text-xs text-ink-muted font-mono">
                {settings.matteColor.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-ink-subtle mt-1.5">
              When converting transparent images to JPG, this color fills the transparent areas.
            </p>
          </div>

          {/* Web-friendly names */}
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.slugifyNames}
              onChange={(e) => update({ slugifyNames: e.target.checked })}
              className="rounded border-edge-strong accent-primary"
            />
            <div>
              <span className="text-xs font-medium text-ink">Clean filenames for web</span>
              <p className="text-[11px] text-ink-subtle">
                Removes spaces and special characters (e.g.,{' '}
                <code className="font-mono text-primary">my-photo.webp</code>)
              </p>
            </div>
          </label>
        </div>

        {/* Footer Actions */}
        <div className="mt-6 pt-4 border-t border-edge flex items-center justify-between gap-3">
          {onResetDefaults ? (
            <button
              type="button"
              onClick={onResetDefaults}
              className="text-xs text-ink-subtle hover:text-ink transition cursor-pointer"
            >
              Reset to defaults
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-edge bg-surface-subtle text-ink-muted px-3.5 py-2 text-xs font-medium hover:bg-surface-hover hover:text-ink transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => {
                if (hasItems) {
                  onReapply(settings);
                }
                onClose();
              }}
              className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:bg-primary-hover transition cursor-pointer shadow-sm"
            >
              {hasItems ? 'Apply & Re-convert' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
