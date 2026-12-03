'use client';

import React from 'react';
import { fixed } from '@/components/QFT/Vacuum/plot';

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

/** A whole number with thousands separators. */
export function grouped(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** A height on the critical line, with thousands separators and a fixed number of decimals. */
export function height(t: number, decimals = 3): string {
  if (!Number.isFinite(t)) return '—';
  const text = Math.abs(t).toFixed(decimals);
  const [whole, fraction] = text.split('.');
  const body = Number(whole).toLocaleString('en-US') + (fraction ? `.${fraction}` : '');
  return (t < 0 && Number(text) !== 0 ? '−' : '') + body;
}

/** A complex number as "a + bi" with true minus signs. */
export function formatComplex(re: number, im: number, decimals = 4): string {
  if (!Number.isFinite(re) || !Number.isFinite(im)) return '—';
  const imaginary = Math.abs(im).toFixed(decimals);
  return `${fixed(re, decimals)} ${im < 0 && Number(imaginary) !== 0 ? '−' : '+'} ${imaginary}i`;
}

/** A power of ten as a label: 10⁶. */
export function powerOfTen(exponent: number): string {
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return `10${String(exponent)
    .split('')
    .map((d) => digits[Number(d)])
    .join('')}`;
}
