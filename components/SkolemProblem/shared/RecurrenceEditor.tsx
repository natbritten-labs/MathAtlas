'use client';

import React from 'react';
import { ActionButton, OptionGroup } from '@/components/shared/DemoControls';
import { EXAMPLES } from '@/lib/skolem/data';
import { formatRecurrence } from './format';

/**
 * Pick an order, coefficients and starting values, or a preset. Coefficients and starting values are
 * clamped to a range so that every combination stays fast to run.
 */

export interface RecurrenceSpec {
  coeffs: number[];
  init: number[];
}

export const specOf = (id: string): RecurrenceSpec => {
  const e = EXAMPLES.find((x) => x.id === id);
  if (!e) throw new Error(`Unknown example ${id}`);
  return { coeffs: [...e.coeffs], init: [...e.init] };
};

function IntInput({
  value,
  onChange,
  min,
  max,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  label: string;
}) {
  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      title={label}
      min={min}
      max={max}
      value={value}
      onChange={(e) => {
        const v = Math.round(Number(e.target.value));
        if (Number.isFinite(v)) onChange(Math.max(min, Math.min(max, v)));
      }}
      className="w-14 rounded-md border bg-background px-1.5 py-1 text-center font-mono text-sm text-foreground"
    />
  );
}

export function RecurrenceEditor({
  value,
  onChange,
  presets = [],
  orders = [1, 2, 3, 4, 5, 6],
  coeffRange = 20,
  initRange = 50,
}: {
  value: RecurrenceSpec;
  onChange: (spec: RecurrenceSpec) => void;
  /** Example ids from lib/skolem/data. */
  presets?: readonly string[];
  orders?: readonly number[];
  coeffRange?: number;
  initRange?: number;
}) {
  const k = value.coeffs.length;
  const setOrder = (n: number) => {
    const coeffs = Array.from({ length: n }, (_, i) => value.coeffs[i] ?? 0);
    const init = Array.from({ length: n }, (_, i) => value.init[i] ?? 0);
    if (coeffs[n - 1] === 0) coeffs[n - 1] = 1;
    onChange({ coeffs, init });
  };
  return (
    <div className="space-y-2">
      {presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Examples:</span>
          {presets.map((id) => {
            const e = EXAMPLES.find((x) => x.id === id);
            if (!e) return null;
            return (
              <ActionButton key={id} onClick={() => onChange(specOf(id))} title={e.note}>
                {e.label}
              </ActionButton>
            );
          })}
        </div>
      )}
      {orders.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Order</span>
          <OptionGroup aria-label="Order" options={orders.map((n) => ({ value: n, label: String(n) }))} value={k} onValueChange={setOrder} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-muted-foreground">Coefficients a₁…a{k === 1 ? '₁' : `${'₀₁₂₃₄₅₆₇₈₉'[k]}`}</span>
          {value.coeffs.map((c, i) => (
            <IntInput
              key={`c${i}`}
              label={`Coefficient a${i + 1}`}
              value={c}
              min={-coeffRange}
              max={coeffRange}
              onChange={(v) => onChange({ ...value, coeffs: value.coeffs.map((x, j) => (j === i ? v : x)) })}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-muted-foreground">Starting values</span>
          {value.init.map((c, i) => (
            <IntInput
              key={`u${i}`}
              label={`Starting value u(${i})`}
              value={c}
              min={-initRange}
              max={initRange}
              onChange={(v) => onChange({ ...value, init: value.init.map((x, j) => (j === i ? v : x)) })}
            />
          ))}
        </div>
      </div>
      <p className="font-mono text-xs text-foreground/80">{formatRecurrence(value.coeffs)}</p>
    </div>
  );
}
