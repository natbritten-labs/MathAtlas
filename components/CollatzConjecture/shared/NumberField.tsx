'use client';

import React from 'react';
import { INK } from './palette';

/**
 * A labelled text box for a number, with the parse error (if any) shown beneath it. Parsing is left
 * to the demo (see lib/collatz/input.ts), which passes the error message back in.
 */
export function NumberField({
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
        className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-sm text-foreground"
        value={value}
        inputMode="numeric"
        spellCheck={false}
        autoComplete="off"
        placeholder={placeholder}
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
