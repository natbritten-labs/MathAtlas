'use client';

import React from 'react';
import { INK } from './palette';

/**
 * A labelled, monospaced text area for machine rules, grammars, programs and terms, with the
 * parse error (if any) shown beneath it. Parsing is left to the demo, which passes the message in.
 */
export function CodeField({
  label,
  value,
  onChange,
  error,
  rows = 6,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  error?: string | null;
  rows?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={`block text-xs text-muted-foreground ${className ?? ''}`}>
      {label}
      <textarea
        className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-base text-foreground sm:text-sm"
        value={value}
        rows={rows}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <span className="mt-1 block text-xs" style={{ color: INK.reject }}>
          {error[0].toUpperCase() + error.slice(1)}
          {/[.!?]$/.test(error) ? '' : '.'}
        </span>
      )}
    </label>
  );
}

/** A one-line monospaced input with an error beneath, for words, regexes and terms. */
export function WordField({
  label,
  value,
  onChange,
  error,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  error?: string | null;
  placeholder?: string;
  className?: string;
}) {
  return (
    <label className={`block text-xs text-muted-foreground ${className ?? ''}`}>
      {label}
      <input
        type="text"
        className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-base text-foreground sm:text-sm"
        value={value}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <span className="mt-1 block text-xs" style={{ color: INK.reject }}>
          {error[0].toUpperCase() + error.slice(1)}
          {/[.!?]$/.test(error) ? '' : '.'}
        </span>
      )}
    </label>
  );
}
