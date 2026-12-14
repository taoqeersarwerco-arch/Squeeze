'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';

export interface AnimatedTabItem {
  id: string;
  label: string;
  badge?: string;
}

interface AnimatedTabsProps {
  items: AnimatedTabItem[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
  fullWidth?: boolean;
}

export function AnimatedTabs({
  items,
  value,
  onChange,
  ariaLabel,
  size = 'md',
  className = '',
  fullWidth = false,
}: AnimatedTabsProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [clipInset, setClipInset] = useState<string | null>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const activeBtn = btnRefs.current[value];
    if (!track || !activeBtn) return;

    const updateClip = () => {
      const trackWidth = track.clientWidth;
      if (trackWidth <= 0) return;
      const left = activeBtn.offsetLeft;
      const right = Math.max(0, trackWidth - (left + activeBtn.offsetWidth));
      setClipInset(`inset(4px ${right}px 4px ${left}px round 9999px)`);
    };

    updateClip();

    const ro = new ResizeObserver(updateClip);
    ro.observe(track);
    ro.observe(activeBtn);
    return () => ro.disconnect();
  }, [value, items]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') {
      return;
    }
    e.preventDefault();
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
    if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
    if (e.key === 'Home') nextIdx = 0;
    if (e.key === 'End') nextIdx = items.length - 1;
    const target = items[nextIdx];
    if (target) {
      onChange(target.id);
      btnRefs.current[target.id]?.focus();
    }
  };

  const padClass =
    size === 'sm' ? 'px-3.5 py-1.5 text-[12px]' : 'px-4 py-2 text-[13px]';

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative p-1 rounded-full studio-card bg-surface/90 ${
        fullWidth ? 'flex w-full' : 'inline-flex'
      } items-center gap-0.5 select-none ${className}`}
    >
      {/* Single GPU-composited sliding pill indicator using clip-path inset */}
      {clipInset && (
        <div
          aria-hidden="true"
          className="tab-pill-indicator pointer-events-none absolute inset-0 rounded-full bg-primary shadow-sm"
          style={{ clipPath: clipInset }}
        />
      )}

      {items.map((item, idx) => {
        const isActive = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              btnRefs.current[item.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full whitespace-nowrap active:scale-[0.98] transition-colors duration-200 ${padClass} ${
              fullWidth ? 'flex-1' : ''
            } ${
              isActive
                ? clipInset
                  ? 'font-bold text-primary-foreground underline decoration-current/45 underline-offset-4'
                  : 'font-bold bg-primary text-primary-foreground shadow-sm underline decoration-current/45 underline-offset-4'
                : 'font-semibold text-ink-muted hover:text-ink'
            }`}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full transition-colors duration-200 ${
                  isActive
                    ? 'bg-primary-foreground/15 text-primary-foreground'
                    : 'bg-surface-strong text-ink-subtle'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
