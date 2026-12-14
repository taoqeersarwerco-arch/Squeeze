'use client';

import React, { useState } from 'react';
import { Check, MessageSquare, ThumbsDown, ThumbsUp } from 'lucide-react';
import { trackToolEvent } from '@/lib/analytics';

interface ToolFeedbackWidgetProps {
  toolId: string;
}

export function ToolFeedbackWidget({ toolId }: ToolFeedbackWidgetProps) {
  const [rating, setRating] = useState<'up' | 'down' | null>(null);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  const handleRate = (choice: 'up' | 'down') => {
    setRating(choice);
    trackToolEvent({
      event: 'tool_feedback',
      tool: toolId,
      rating: choice,
    });
  };

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return;
    trackToolEvent({
      event: 'tool_feedback',
      tool: toolId,
      rating,
      note,
    });
    setSent(true);
  };

  return (
    <section
      aria-label="Tool feedback"
      className="studio-tile p-4 sm:p-5 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[13px] font-bold text-ink">Did this tool help cleanly?</p>
          <p className="text-[11px] text-ink-muted">
            Anonymous one-click feedback — never includes filenames or your files.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Thumbs up"
            aria-pressed={rating === 'up'}
            onClick={() => handleRate('up')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-semibold transition-colors ${
              rating === 'up'
                ? 'bg-accent-soft border-accent-border text-accent'
                : 'bg-surface border-edge text-ink-muted hover:text-ink hover:border-edge-strong'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>Worked</span>
          </button>
          <button
            type="button"
            aria-label="Thumbs down"
            aria-pressed={rating === 'down'}
            onClick={() => handleRate('down')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12px] font-semibold transition-colors ${
              rating === 'down'
                ? 'bg-primary-soft border-primary-border text-primary'
                : 'bg-surface border-edge text-ink-muted hover:text-ink hover:border-edge-strong'
            }`}
          >
            <ThumbsDown className="w-3.5 h-3.5" />
            <span>Issue</span>
          </button>
        </div>
      </div>

      {rating && !sent && (
        <form onSubmit={handleSubmitNote} className="flex flex-col sm:flex-row gap-2 pt-1">
          <label htmlFor={`fb-${toolId}`} className="sr-only">
            Optional short feedback note
          </label>
          <div className="relative flex-1">
            <MessageSquare className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id={`fb-${toolId}`}
              type="text"
              maxLength={350}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                rating === 'down'
                  ? 'What went wrong? (optional — never share private details)'
                  : 'Anything we can make faster or clearer? (optional)'
              }
              className="w-full h-9 pl-8 pr-3 rounded-[var(--radius-inner)] bg-surface border border-edge text-[12px] text-ink placeholder:text-ink-subtle focus:outline-none focus:border-primary/60"
            />
          </div>
          <button
            type="submit"
            disabled={!note.trim()}
            className="px-4 h-9 rounded-full bg-primary hover:bg-primary-hover text-primary-foreground text-[12px] font-semibold disabled:opacity-45 shrink-0"
          >
            Send note
          </button>
        </form>
      )}

      {sent && (
        <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent">
          <Check className="w-3.5 h-3.5" />
          <span>Thanks! Your anonymous note helps improve Squeeze.</span>
        </p>
      )}
    </section>
  );
}
