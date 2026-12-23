'use client';

import React from 'react';
import { INK } from './palette';

export { Axes, FONT, PixelSvg, WRAP_STAT, linear, niceTicks, pathThrough, superscript, tickText, useInView, useWidth } from '@/components/CollatzConjecture/shared/chart';

/** The dark drawing surface at the top of a demo. */
export function Board({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-3 p-3 text-sm ${className}`} style={{ background: INK.background, color: INK.text }}>
      {children}
    </div>
  );
}

/** A labelled text box for a number, with the parse error (if any) beneath it. Sixteen-pixel text on phones stops iOS zooming in. */
export function NumberField({ label, value, onChange, error, className = '' }: { label: string; value: string; onChange: (text: string) => void; error?: string | null; className?: string }) {
  return (
    <label className={`block text-xs text-muted-foreground ${className}`}>
      {label}
      <input
        type="text"
        className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-base text-foreground sm:text-sm"
        value={value}
        inputMode="text"
        spellCheck={false}
        autoComplete="off"
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <span className="mt-1 block text-xs" style={{ color: INK.fails }}>
          {error[0].toUpperCase() + error.slice(1)}.
        </span>
      )}
    </label>
  );
}

/** A coloured word in running text or a formula. */
export function Ink({ c, children }: { c: string; children: React.ReactNode }) {
  return <span style={{ color: c }}>{children}</span>;
}

/** A small swatch and its meaning, for legends under a drawing. */
export function Key({ items }: { items: readonly (readonly [colour: string, meaning: React.ReactNode])[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: INK.dim }}>
      {items.map(([colour, meaning], i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: colour }} />
          {meaning}
        </span>
      ))}
    </div>
  );
}
