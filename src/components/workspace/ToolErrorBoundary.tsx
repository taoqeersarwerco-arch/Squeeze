'use client';

import React from 'react';
import { AlertTriangle, Check, Copy, RotateCcw } from 'lucide-react';

interface ToolErrorBoundaryProps {
  toolName?: string;
  children: React.ReactNode;
}

interface ToolErrorBoundaryState {
  error: Error | null;
  copied: boolean;
}

function buildSafeDiagnosticPayload(error: Error, toolName?: string): string {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const win = typeof window !== 'undefined' ? window : null;

  const info = {
    tool: toolName || 'unknown',
    route: win?.location?.pathname || 'unknown',
    timestamp: new Date().toISOString(),
    userAgent: nav?.userAgent || 'unknown',
    platform: nav?.platform || 'unknown',
    viewport: win ? `${win.innerWidth}x${win.innerHeight}` : 'unknown',
    hardwareConcurrency: nav?.hardwareConcurrency ?? null,
    deviceMemoryGb: (nav as { deviceMemory?: number } | null)?.deviceMemory ?? null,
    online: nav?.onLine ?? null,
    errorName: error.name || 'Error',
    errorMessage: error.message || 'Unknown error',
  };

  return JSON.stringify(info, null, 2);
}

export class ToolErrorBoundary extends React.Component<
  ToolErrorBoundaryProps,
  ToolErrorBoundaryState
> {
  constructor(props: ToolErrorBoundaryProps) {
    super(props);
    this.state = { error: null, copied: false };
  }

  static getDerivedStateFromError(error: Error): Partial<ToolErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('ToolErrorBoundary caught error:', error);
    }
  }

  private handleReset = () => {
    this.setState({ error: null, copied: false });
  };

  private handleCopyDiagnostics = async () => {
    if (!this.state.error || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(
        buildSafeDiagnosticPayload(this.state.error, this.props.toolName)
      );
      this.setState({ copied: true });
      setTimeout(() => {
        this.setState((prev) => (prev.copied ? { ...prev, copied: false } : prev));
      }, 2000);
    } catch {
      // Clipboard write unavailable
    }
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="studio-tray">
          <div className="studio-card p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-[var(--radius-inner)] bg-[var(--danger-soft)] border border-[var(--danger-border)] flex items-center justify-center text-[var(--danger)] shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <div className="space-y-1.5">
                <h2 className="text-[18px] font-bold text-ink">
                  This tool ran into an unexpected error
                </h2>
                <p className="text-[13px] text-ink-muted leading-relaxed">
                  {this.state.error.message ||
                    'Something went wrong while working in your browser. Your files stayed on your device.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[13px] font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset tool</span>
              </button>

              <button
                type="button"
                onClick={this.handleCopyDiagnostics}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-surface hover:bg-surface-strong border border-edge text-[12px] font-semibold text-ink"
              >
                {this.state.copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-accent" />
                    <span>Diagnostics copied (no files included)</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-primary" />
                    <span>Something broke — copy diagnostic info</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
