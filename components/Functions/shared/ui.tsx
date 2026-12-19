'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { readFormula, type Fn } from '@/lib/functions/formula';
import { INK } from './palette';

/** The dark panel a demo's charts sit in. */
export function Stage({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`p-3 ${className}`} style={{ background: INK.background, color: INK.text }}>
      {children}
    </div>
  );
}

/** A legend under a chart: a swatch and a name for each colour in it. */
export function Key({ items }: { items: readonly { colour: string; label: React.ReactNode; dashed?: boolean; dot?: boolean }[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs" style={{ color: INK.text }}>
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <svg width="18" height="10" aria-hidden="true">
            {item.dot ? <circle cx="9" cy="5" r="4" fill={item.colour} /> : <line x1="1" x2="17" y1="5" y2="5" stroke={item.colour} strokeWidth="2.5" strokeDasharray={item.dashed ? '4 3' : undefined} />}
          </svg>
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

export interface TypedFormula {
  src: string;
  setSrc: (src: string) => void;
  /** The last formula that could be read; it stays on screen while a new one is being typed. */
  f: Fn;
  text: string;
  error: string | null;
}

/** A formula the reader can retype. `initial` must be readable. */
export function useFormula(initial: string): TypedFormula {
  const [src, setSrc] = useState(initial);
  const [good, setGood] = useState(() => {
    const r = readFormula(initial);
    return { f: r.f ?? (() => NaN), text: r.text };
  });
  const [error, setError] = useState<string | null>(null);
  return {
    src,
    setSrc: (next) => {
      setSrc(next);
      const r = readFormula(next);
      setError(r.error);
      if (r.f) setGood({ f: r.f, text: r.text });
    },
    f: good.f,
    text: good.text,
    error,
  };
}

const INPUT = 'w-full rounded-md border bg-background px-2 py-1.5 font-mono text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:text-sm';

/** The box a formula is typed into, with its error and some examples to try. */
export function FormulaField({ formula, label, name = 'f(x)', presets = [] }: { formula: TypedFormula; label: string; name?: string; presets?: readonly (string | { src: string; label: string })[] }) {
  return (
    <div className="space-y-2">
      <label className="block text-xs text-muted-foreground">
        {label}
        <span className="mt-1 flex items-center gap-2">
          <span className="shrink-0 font-mono text-sm text-foreground">{name} =</span>
          <input
            className={INPUT}
            value={formula.src}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="none"
            aria-label={label}
            aria-invalid={formula.error ? true : undefined}
            onChange={(e) => formula.setSrc(e.target.value)}
          />
        </span>
      </label>
      {formula.error && (
        <p className="text-xs text-rose-700 dark:text-rose-300" role="status">
          {formula.error}. Still showing {formula.text}.
        </p>
      )}
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => {
            const { src, label: text } = typeof p === 'string' ? { src: p, label: p } : p;
            return (
              <ActionButton key={src} onClick={() => formula.setSrc(src)} className="h-7 px-2 font-mono text-xs">
                {text}
              </ActionButton>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** A box for one number. The text is the reader's; the value only changes when it is in range. */
export function NumberBox({ label, value, onChange, min, max, className = '' }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const parsed = draft === null ? value : Number(draft.trim().replace('−', '-') || NaN);
  const ok = Number.isFinite(parsed) && parsed >= min && parsed <= max;
  return (
    <label className={`block text-xs text-muted-foreground ${className}`}>
      {label}
      <input
        className={`mt-1 ${INPUT}`}
        value={draft ?? String(value)}
        inputMode={min < 0 ? 'text' : 'decimal'}
        autoComplete="off"
        aria-label={label}
        aria-invalid={ok ? undefined : true}
        onChange={(e) => {
          setDraft(e.target.value);
          const v = Number(e.target.value.trim().replace('−', '-') || NaN);
          if (Number.isFinite(v) && v >= min && v <= max) onChange(v);
        }}
        onBlur={() => setDraft(null)}
      />
      {!ok && (
        <span className="mt-1 block text-rose-700 dark:text-rose-300">
          A number from {String(min).replace('-', '−')} to {max}
        </span>
      )}
    </label>
  );
}
