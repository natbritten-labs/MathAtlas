'use client';

import React from 'react';
import type { ParseResult } from '@/lib/set-theory/algebra';

/**
 * A text box for a set expression, with the reading error (if any) shown under it and the place
 * where reading failed marked.
 */
export function ExpressionField({
  id,
  label,
  value,
  parsed,
  onChange,
  inputRef,
  tone = '#60a5fa',
}: {
  id: string;
  label: React.ReactNode;
  value: string;
  parsed: ParseResult;
  onChange: (text: string) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  tone?: string;
}) {
  const error = parsed.ok ? null : parsed;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        value={value}
        maxLength={80}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="w-full rounded-md border bg-background px-3 py-2 font-mono text-base"
        style={{ borderColor: error ? '#fb7185' : tone }}
      />
      {error && (
        <div id={`${id}-error`} className="rounded-md border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-xs" role="status">
          <div className="font-mono text-sm break-all">
            {value.slice(0, error.position)}
            <mark className="rounded-sm bg-rose-400/80 px-0.5 text-black">{value[error.position] && value[error.position] !== ' ' ? value[error.position] : ' '}</mark>
            {value.slice(error.position + 1)}
          </div>
          <div className="mt-1 text-rose-200">{error.message}. The last expression that could be read is still shown.</div>
        </div>
      )}
    </div>
  );
}
