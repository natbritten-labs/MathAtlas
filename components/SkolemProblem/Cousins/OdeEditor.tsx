'use client';

import React from 'react';
import { OptionGroup } from '@/components/shared/DemoControls';

/** Order, integer coefficients and integer initial values for f⁽ᵏ⁾ = a₁f⁽ᵏ⁻¹⁾ + … + a_k·f. */

export interface OdeSpec {
  coeffs: number[];
  init: number[];
}

const PRIMES = ['f', 'f′', 'f″', 'f‴', 'f⁗'];
const deriv = (j: number): string => (j < PRIMES.length ? PRIMES[j] : `f⁽${j}⁾`);

/** "f‴ = −f′" style. */
export function formatOde(coeffs: readonly number[]): string {
  const k = coeffs.length;
  const parts: string[] = [];
  coeffs.forEach((c, i) => {
    if (c === 0) return;
    const term = `${Math.abs(c) === 1 ? '' : Math.abs(c)}${deriv(k - 1 - i)}`;
    if (!parts.length) parts.push(c < 0 ? `−${term}` : term);
    else parts.push(c < 0 ? `− ${term}` : `+ ${term}`);
  });
  return `${deriv(k)} = ${parts.length ? parts.join(' ') : '0'}`;
}

function IntInput({ value, onChange, label, range }: { value: number; onChange: (v: number) => void; label: string; range: number }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      title={label}
      min={-range}
      max={range}
      value={value}
      onChange={(e) => {
        const v = Math.round(Number(e.target.value));
        if (Number.isFinite(v)) onChange(Math.max(-range, Math.min(range, v)));
      }}
      className="w-14 rounded-md border bg-background px-1.5 py-1 text-center font-mono text-sm text-foreground"
    />
  );
}

export function OdeEditor({ value, onChange, orders = [1, 2, 3, 4, 5] }: { value: OdeSpec; onChange: (v: OdeSpec) => void; orders?: readonly number[] }) {
  const k = value.coeffs.length;
  const setOrder = (n: number) =>
    onChange({ coeffs: Array.from({ length: n }, (_, i) => value.coeffs[i] ?? 0), init: Array.from({ length: n }, (_, i) => value.init[i] ?? 0) });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Order</span>
        <OptionGroup aria-label="Order" options={orders.map((n) => ({ value: n, label: String(n) }))} value={k} onValueChange={setOrder} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-muted-foreground">Coefficients</span>
          {value.coeffs.map((c, i) => (
            <IntInput
              key={`c${i}`}
              label={`Coefficient of ${deriv(k - 1 - i)}`}
              value={c}
              range={9}
              onChange={(v) => onChange({ ...value, coeffs: value.coeffs.map((x, j) => (j === i ? v : x)) })}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs text-muted-foreground">Initial values</span>
          {value.init.map((c, i) => (
            <IntInput
              key={`u${i}`}
              label={`${deriv(i)}(0)`}
              value={c}
              range={20}
              onChange={(v) => onChange({ ...value, init: value.init.map((x, j) => (j === i ? v : x)) })}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
