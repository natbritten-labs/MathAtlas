'use client';

import React from 'react';
import { INK } from './palette';

/** A labelled one-line text input with its error (if any) underneath. 16px text on phones so iOS does not zoom. */
export function TextField({
  label,
  value,
  onChange,
  error,
  placeholder,
  numeric = false,
  className,
  maxLength = 400,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  placeholder?: string;
  numeric?: boolean;
  className?: string;
  maxLength?: number;
}) {
  return (
    <label className={`block text-xs text-muted-foreground ${className ?? ''}`}>
      {label}
      <input
        type="text"
        className="mt-1 w-full rounded-md border bg-background px-2 py-1 font-mono text-base text-foreground sm:text-sm"
        value={value}
        inputMode={numeric ? 'numeric' : undefined}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && (
        <span className="mt-1 block text-xs" style={{ color: INK.wrong }}>
          {error[0].toUpperCase() + error.slice(1)}.
        </span>
      )}
    </label>
  );
}
