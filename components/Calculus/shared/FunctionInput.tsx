'use client';

import React, { useEffect, useId, useState } from 'react';
import { cn } from '@/lib/utils';
import { tryParse, type Expr } from '@/lib/calculus/expr';
import { MathText } from '@/components/shared/MathText';

/**
 * A formula box: the reader types a function, it is parsed as they type, and
 * `onChange` fires only with formulas that parse. Errors show inline; the last
 * good formula stays in force. Presets appear as chips underneath.
 */
export function FunctionInput({
  label = 'f(x) =',
  value,
  onChange,
  vars = ['x'],
  presets = [],
  className,
  'aria-label': ariaLabel,
}: {
  label?: React.ReactNode;
  /** the formula source currently in force */
  value: string;
  onChange: (source: string, expr: Expr) => void;
  vars?: readonly string[];
  presets?: readonly { label: React.ReactNode; value: string }[];
  className?: string;
  'aria-label'?: string;
}) {
  const id = useId();
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);

  // follow outside changes (preset buttons elsewhere, resets)
  useEffect(() => {
    setText(value);
    setError(null);
  }, [value]);

  const commit = (src: string) => {
    setText(src);
    const r = tryParse(src, vars);
    if (r.expr) {
      setError(null);
      onChange(src, r.expr);
    } else setError(r.error);
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="shrink-0 font-serif text-sm italic text-muted-foreground">
          {label}
        </label>
        <input
          id={id}
          value={text}
          onChange={(e) => commit(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          aria-label={ariaLabel ?? (typeof label === 'string' ? label : 'formula')}
          aria-invalid={!!error}
          className={cn(
            'min-w-0 flex-1 rounded-md border bg-background px-3 py-1.5 font-mono text-sm outline-none',
            'focus-visible:ring-2 focus-visible:ring-primary/50',
            error && 'border-rose-500/70'
          )}
        />
      </div>
      {error && <p className="text-xs text-rose-500">{error}</p>}
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => commit(p.value)}
              className={cn(
                'rounded-full border px-2.5 py-0.5 font-mono text-xs transition-colors',
                p.value === value ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted'
              )}
            >
              {typeof p.label === 'string' ? <MathText>{p.label}</MathText> : p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
