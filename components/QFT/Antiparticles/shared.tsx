'use client';

import React from 'react';

const SUPERSCRIPT: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

/** A small or large number as "3.2 × 10⁻⁵"; ordinary sizes as plain decimals. */
export function sci(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const a = Math.abs(value);
  if (a >= 0.01 && a < 1000) return value.toPrecision(digits + 1).replace('-', '−');
  let e = Math.floor(Math.log10(a));
  let mantissa = a / 10 ** e;
  if (mantissa.toFixed(digits - 1) === '10.0' || Number(mantissa.toFixed(digits - 1)) >= 10) {
    mantissa /= 10;
    e += 1;
  }
  const exponent = String(e)
    .split('')
    .map((c) => SUPERSCRIPT[c])
    .join('');
  return `${value < 0 ? '−' : ''}${mantissa.toFixed(digits - 1)} × 10${exponent}`;
}

/** A fixed-point number with a typographic minus sign. */
export function fixed(value: number, digits = 2): string {
  const s = value.toFixed(digits);
  return (Number(s) === 0 ? s.replace('-', '') : s).replace('-', '−');
}

/** A proportion as a percentage. */
export function percent(x: number): string {
  if (Math.abs(x) < 1e-9) return '0%';
  if (x > 0 && x < 0.001) return `${sci(100 * x)}%`;
  return `${(100 * x).toFixed(1)}%`;
}

/** A row of colour chips naming what each curve is. */
export function Legend({ items }: { items: Array<{ colour: string; label: string; dashed?: boolean }> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className="inline-block h-0 w-5"
            style={{ borderTop: `2px ${item.dashed ? 'dashed' : 'solid'} ${item.colour}` }}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
