'use client';

import React from 'react';
import { SAMPLE_TEXTS } from '@/lib/crypto/english';

/** Pieces shared by the three Secret Writing demos: choosing a message and drawing coloured text. */

export const OWN = 'own';

/**
 * Prepare typed text for a classical cipher: accents are dropped (é becomes e) so that every letter is
 * one of the 26 the cipher changes; other symbols (digits, emoji, other scripts) pass through unchanged.
 */
export function cleanText(text: string, maxLength: number): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .slice(0, maxLength);
}

export function sampleText(id: string): string {
  return (SAMPLE_TEXTS.find((s) => s.id === id) ?? SAMPLE_TEXTS[0]).text;
}

/** A sample-passage chooser with a "your own text" option and its text box. */
export function MessagePicker({
  source,
  onSource,
  own,
  onOwn,
  maxLength,
  placeholder,
  label = 'Message',
}: {
  source: string;
  onSource: (id: string) => void;
  own: string;
  onOwn: (text: string) => void;
  maxLength: number;
  placeholder: string;
  label?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>{label}</span>
        <select
          value={source}
          onChange={(e) => onSource(e.target.value)}
          className="min-w-0 max-w-full rounded-md border border-input bg-background px-2 py-1 text-sm text-foreground"
        >
          {SAMPLE_TEXTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
          <option value={OWN}>Your own text…</option>
        </select>
      </label>
      {source === OWN && (
        <div>
          <textarea
            value={own}
            maxLength={maxLength}
            onChange={(e) => onOwn(e.target.value)}
            placeholder={placeholder}
            rows={3}
            aria-label="Your own text"
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <div className="text-right text-[10px] text-muted-foreground">
            {own.length} / {maxLength} characters; accents are dropped (é becomes e), other symbols pass through unchanged
          </div>
        </div>
      )}
    </div>
  );
}

/** A box of monospace text that wraps anywhere and scrolls if it is very long. */
export function TextBox({
  title,
  colour,
  children,
  className = '',
}: {
  title: React.ReactNode;
  colour?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border border-border/60 p-3 ${className}`}>
      <div className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">{title}</div>
      <div
        className="relative max-h-48 overflow-y-auto whitespace-pre-wrap break-all font-mono text-[13px] leading-relaxed"
        style={colour ? { color: colour } : undefined}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Text drawn in runs of colour: `styleOf(i)` gives a style key for character i, and consecutive
 * characters with the same key share one span (a long text is a few dozen spans, not a thousand).
 */
export function RunText({
  text,
  styleOf,
  styles,
}: {
  text: string;
  styleOf: (i: number) => string;
  styles: Record<string, React.CSSProperties>;
}) {
  const runs: { key: string; text: string }[] = [];
  for (let i = 0; i < text.length; i++) {
    const key = styleOf(i);
    const last = runs[runs.length - 1];
    if (last && last.key === key) last.text += text[i];
    else runs.push({ key, text: text[i] });
  }
  return (
    <>
      {runs.map((r, i) => (
        <span key={i} style={styles[r.key]}>
          {r.text}
        </span>
      ))}
    </>
  );
}

/** Position just after the `n`-th A–Z letter of a text (the whole text if it has fewer). */
export function cutAfterLetters(text: string, n: number): number {
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/[A-Za-z]/.test(text[i])) {
      seen++;
      if (seen === n) return i + 1;
    }
  }
  return text.length;
}
