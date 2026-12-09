'use client';

import React from 'react';

/** Small integer inputs for matrices and vectors, clamped to a range. */

function IntInput({ value, onChange, min, max, label }: { value: number; onChange: (v: number) => void; min: number; max: number; label: string }) {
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

export function IntMatrixInput({
  name,
  value,
  onChange,
  range = 9,
}: {
  name: string;
  value: number[][];
  onChange: (m: number[][]) => void;
  range?: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-sm text-muted-foreground">{name} =</span>
      <div className="inline-grid gap-1 border-x-2 border-muted-foreground/40 px-1" style={{ gridTemplateColumns: `repeat(${value.length}, auto)` }}>
        {value.map((row, i) =>
          row.map((x, j) => (
            <IntInput
              key={`${i}-${j}`}
              label={`${name} row ${i + 1}, column ${j + 1}`}
              value={x}
              min={-range}
              max={range}
              onChange={(v) => onChange(value.map((r, a) => r.map((y, b) => (a === i && b === j ? v : y))))}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function IntVectorInput({
  name,
  value,
  onChange,
  range = 9,
}: {
  name: string;
  value: number[];
  onChange: (v: number[]) => void;
  range?: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-sm text-muted-foreground">{name} =</span>
      <div className="flex gap-1">
        {value.map((x, i) => (
          <IntInput key={i} label={`${name} entry ${i + 1}`} value={x} min={-range} max={range} onChange={(v) => onChange(value.map((y, j) => (j === i ? v : y)))} />
        ))}
      </div>
    </div>
  );
}

/** Radial log scaling: keep the direction of p, replace its length r by log₁₀(1 + r). Lines through 0 stay put. */
export function radialLog(p: readonly number[]): number[] {
  const r = Math.hypot(...p);
  if (r === 0 || !Number.isFinite(r)) return p.map(() => 0);
  const s = Math.log10(1 + r) / r;
  return p.map((x) => x * s);
}

/** radialLog for exact vectors of any size, via the logarithm of the largest entry. */
export function radialLogBig(p: readonly bigint[]): number[] {
  let maxDigits = 0;
  for (const x of p) maxDigits = Math.max(maxDigits, (x < BigInt(0) ? -x : x).toString().length);
  if (maxDigits <= 15) return radialLog(p.map(Number));
  // Scale down by a power of ten so that the direction survives in floating point.
  const shift = BigInt(10) ** BigInt(maxDigits - 15);
  const q = p.map((x) => Number(x / shift));
  const r = Math.hypot(...q);
  if (r === 0) return p.map(() => 0);
  const logLen = Math.log10(r) + (maxDigits - 15);
  return q.map((x) => (x / r) * logLen);
}
