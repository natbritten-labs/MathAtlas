import React from 'react';
import type { Complex } from '@/lib/langlands/dual-group';

/* Number formats and two small pieces of notation shared by the Dual Group demos. */

/** A decimal with a real minus sign and a fixed number of places; −0 prints as 0. */
export function fixed(v: number, digits = 3): string {
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** A whole number with a real minus sign. */
export function signed(v: number): string {
  return v < 0 ? `−${Math.abs(v)}` : String(Math.abs(v));
}

/** A complex number to a few places; parts that round to 0 are dropped. */
export function formatComplex(z: Complex, digits = 3): string {
  const tiny = 0.5 * 10 ** -digits;
  const re = Math.abs(z.re) < tiny ? 0 : z.re;
  const im = Math.abs(z.im) < tiny ? 0 : z.im;
  if (im === 0) return fixed(re, digits);
  if (re === 0) return `${fixed(im, digits)}i`;
  return `${fixed(re, digits)} ${im < 0 ? '−' : '+'} ${Math.abs(im).toFixed(digits)}i`;
}

/** Mix two "#rrggbb" colours: t = 0 gives the first, t = 1 the second. */
export function mixColour(from: string, to: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  const parts = [0, 1, 2].map((i) => Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * t));
  return `rgb(${parts.join(', ')})`;
}

/** Smooth start and stop for an animation parameter in [0, 1]. */
export function ease(t: number): number {
  return t * t * (3 - 2 * t);
}

/** A 2 × 2 matrix of whole numbers in square brackets. */
export function IntegerMatrix({ rows, className }: { rows: readonly (readonly number[])[]; className?: string }) {
  return (
    <span
      className={`inline-grid grid-cols-2 gap-x-3 rounded-sm border-x-2 border-current px-2 py-0.5 font-mono text-sm tabular-nums ${className ?? ''}`}
    >
      {rows.flat().map((entry, i) => (
        <span key={i} className="text-right">
          {signed(entry)}
        </span>
      ))}
    </span>
  );
}

/**
 * The Dynkin diagram of a rank 2 system: two nodes, 0 to 3 bonds, and an arrow
 * pointing at the node of the shorter root.
 */
export function DynkinDiagram({
  bonds,
  arrowTo,
  title,
}: {
  bonds: number;
  arrowTo: 0 | 1 | null;
  title: string;
}) {
  const offsets = bonds === 1 ? [0] : bonds === 2 ? [-3.5, 3.5] : bonds === 3 ? [-5, 0, 5] : [];
  const tip = arrowTo === 1 ? 66 : 54;
  const tail = arrowTo === 1 ? 54 : 66;
  return (
    <svg viewBox="0 0 120 44" className="h-11 w-[120px]" role="img" aria-label={title}>
      {offsets.map((dy) => (
        <line key={dy} x1={30} x2={90} y1={18 + dy} y2={18 + dy} stroke="currentColor" strokeWidth={1.5} />
      ))}
      {arrowTo !== null && (
        <polyline
          points={`${tail},9 ${tip},18 ${tail},27`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
      <circle cx={30} cy={18} r={6} fill="#0a0a1a" stroke="currentColor" strokeWidth={2} />
      <circle cx={90} cy={18} r={6} fill="#0a0a1a" stroke="currentColor" strokeWidth={2} />
      <text x={30} y={41} textAnchor="middle" fontSize={10} fill="currentColor">
        1
      </text>
      <text x={90} y={41} textAnchor="middle" fontSize={10} fill="currentColor">
        2
      </text>
    </svg>
  );
}
