'use client';

import React from 'react';
import type { Complex } from '@/lib/rh/complex';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';

/** A coloured dot (or dashed stroke) with a caption, for the legend under a chart. */
export function Key({ colour, dashed, children }: { colour: string; dashed?: boolean; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      {dashed ? (
        <span className="inline-block h-0 w-4 border-t-2 border-dashed" style={{ borderColor: colour }} />
      ) : (
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: colour }} />
      )}
      <span>{children}</span>
    </span>
  );
}

/** A row of legend keys. */
export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">{children}</div>;
}

/** A labelled heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

/** One real number for a readout: fixed decimals at ordinary sizes, scientific at extreme ones. */
export function formatReal(value: number, decimals = 6): string {
  if (!Number.isFinite(value)) return '—';
  const size = Math.abs(value);
  if (size >= 1e5 || (size !== 0 && size < 0.5 * 10 ** -decimals)) return sig(value, 3);
  return fixed(value, decimals);
}

/** A complex number as "a + bi" with true minus signs. */
export function formatComplex(z: Complex | null, decimals = 6): string {
  if (!z || !Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const size = Math.max(Math.abs(z.re), Math.abs(z.im));
  if (size >= 1e5) return `${sig(z.re, 3)} ${z.im < 0 ? '−' : '+'} ${sig(Math.abs(z.im), 3)}i`;
  const imaginary = Math.abs(z.im).toFixed(decimals);
  return `${fixed(z.re, decimals)} ${z.im < 0 && Number(imaginary) !== 0 ? '−' : '+'} ${imaginary}i`;
}

/** The point s as "σ + ti" to two decimals. */
export function formatPoint(s: Complex): string {
  return `${fixed(s.re, 2)} ${s.im < 0 ? '−' : '+'} ${Math.abs(s.im).toFixed(2)}i`;
}

/** Tick values with the rounding noise taken out of the one that should be zero. */
export function cleanTicks(ticks: number[]): number[] {
  const span = Math.abs(ticks[ticks.length - 1] - ticks[0]) || 1;
  return ticks.map((v) => (Math.abs(v) < 1e-9 * span ? 0 : v));
}

/** A whole number with thousands separators. */
export function grouped(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
