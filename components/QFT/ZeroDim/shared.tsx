'use client';

import React from 'react';
import type { Complex } from '@/lib/qft/complex';
import { fixed } from '../Vacuum/plot';

/** A numbered heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4 first:border-t-0">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** log₁₀ of a positive number, held at a floor so that zero can be drawn on a log axis. */
export function log10Floor(value: number, floor: number): number {
  const v = Math.abs(value);
  if (!Number.isFinite(v)) return Infinity;
  return v > 0 ? Math.max(floor, Math.log10(v)) : floor;
}

/** Tick label for a log axis: the canvas helpers turn "10^−5" into a real exponent. */
export function powerOfTen(exponent: number): string {
  return `10^${exponent}`.replace('-', '−');
}

/** "3.5906 + 0.4595 i" with true minus signs. */
export function complexText(z: Complex, decimals = 4): string {
  return `${fixed(z.re, decimals)} ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toFixed(decimals)} i`;
}
