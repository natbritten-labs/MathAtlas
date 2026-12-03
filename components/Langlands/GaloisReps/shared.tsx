'use client';

import React from 'react';
import { type Tally, glOrder, predictedProportion } from '@/lib/langlands/galois-reps';
import { INK, label } from '../shared/canvas';

/*
 * Helpers shared by the three Galois Representations demos: number formats, a
 * 2 × 2 matrix in brackets, and the pair of heat-maps that compares a tally of
 * (trace, determinant) over primes with the shares in the whole of GL₂(F_ℓ).
 */

/** A whole number with a real minus sign: −1, 0, 2. */
export function formatSigned(v: number): string {
  return v < 0 ? `−${Math.abs(v)}` : String(Math.abs(v));
}

/** 1228 → "1,228". */
export function formatCount(v: number): string {
  return v.toLocaleString('en-US');
}

export function percent(x: number, digits = 1): string {
  return `${(100 * x).toFixed(digits)}%`;
}

/** A complex number to a few places: 0.635 + 1.459i, or just the real part when it is real. */
export function formatComplex(z: { re: number; im: number }, digits = 3): string {
  const fixed = (v: number) => {
    const text = Math.abs(v).toFixed(digits);
    return v < 0 && Number(text) !== 0 ? `−${text}` : text;
  };
  if (z.im === 0) return fixed(z.re);
  if (z.re === 0) return `${fixed(z.im)}i`;
  return `${fixed(z.re)} ${z.im < 0 ? '−' : '+'} ${Math.abs(z.im).toFixed(digits)}i`;
}

/** "(x − 2)(x − 4)", "(x − 3)²" or "irreducible" for a quadratic over F_ℓ with the given roots. */
export function quadraticFactorisation(roots: readonly number[]): string {
  const factor = (r: number) => (r === 0 ? 'x' : `(x − ${r})`);
  if (roots.length === 2) return `${factor(roots[0])}${factor(roots[1])}`;
  if (roots.length === 1) return `${factor(roots[0])}²`;
  return 'irreducible';
}

/** A 2 × 2 matrix set in brackets. */
export function MatrixDisplay({
  m,
  colour,
  className,
}: {
  m: readonly [readonly [React.ReactNode, React.ReactNode], readonly [React.ReactNode, React.ReactNode]];
  colour?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-grid grid-cols-2 gap-x-3 gap-y-0.5 rounded-md border-x-2 px-2 py-0.5 text-center align-middle font-mono text-sm ${className ?? ''}`}
      style={{ borderColor: colour ?? 'currentColor', color: colour }}
    >
      <span>{m[0][0]}</span>
      <span>{m[0][1]}</span>
      <span>{m[1][0]}</span>
      <span>{m[1][1]}</span>
    </span>
  );
}

const SMALL = '10px ui-sans-serif, system-ui, sans-serif';

export interface TallyMapOptions {
  tally: Tally;
  /** Colour of the observed map: amber for point counts, sky for coefficients of a form. */
  colour: string;
  observedTitle: string;
  predictedTitle: string;
  /** A (trace, determinant) cell to outline on both maps. */
  highlight?: readonly [number, number] | null;
}

/**
 * Two heat-maps side by side, rows = trace 0 … ℓ − 1 (top to bottom) and
 * columns = determinant 1 … ℓ − 1: on the left the share of primes seen in
 * each cell, on the right the share of matrices of GL₂(F_ℓ) with that trace
 * and determinant. Both use the same brightness scale.
 */
export function drawTallyMaps(ctx: CanvasRenderingContext2D, width: number, height: number, o: TallyMapOptions) {
  const { ell, counts, total } = o.tally;
  const cols = ell - 1;
  const rows = ell;
  const gap = 18;
  const gutter = 20;
  const top = 44;
  const bottom = 8;
  const cell = Math.max(
    3,
    Math.min(Math.floor((width - gap - 2 * gutter - 8) / (2 * cols)), Math.floor((height - top - bottom) / rows), 60),
  );
  const mapW = cell * cols;
  const mapH = cell * rows;
  const x0 = (width - (2 * (gutter + mapW) + gap)) / 2;
  const oy = top + (height - top - bottom - mapH) / 2;
  const brightest = ((ell * ell + ell) / glOrder(ell)) * 1.2;
  const enough = total >= 40 * cols * rows;

  for (let k = 0; k < 2; k++) {
    const ox = x0 + k * (gutter + mapW + gap) + gutter;
    const colour = k === 0 ? o.colour : INK.truth;
    label(ctx, k === 0 ? o.observedTitle : o.predictedTitle, ox + mapW / 2, 12, colour, 'center');
    if (cell >= 11) {
      for (let d = 1; d < ell; d++) label(ctx, String(d), ox + (d - 0.5) * cell, oy - 9, INK.muted, 'center', SMALL);
      for (let t = 0; t < ell; t++) label(ctx, String(t), ox - 6, oy + (t + 0.5) * cell, INK.muted, 'right', SMALL);
    }
    const inset = cell >= 8 ? 1 : 0.5;
    for (let t = 0; t < ell; t++) {
      for (let d = 1; d < ell; d++) {
        const x = ox + (d - 1) * cell;
        const y = oy + t * cell;
        const share = k === 0 ? (total ? counts[t * ell + d] / total : 0) : predictedProportion(ell, t, d);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
        ctx.fillRect(x + inset / 2, y + inset / 2, cell - inset, cell - inset);
        if (share > 0) {
          ctx.globalAlpha = Math.min(1, 0.12 + (0.88 * share) / brightest);
          ctx.fillStyle = colour;
          ctx.fillRect(x + inset / 2, y + inset / 2, cell - inset, cell - inset);
          ctx.globalAlpha = 1;
        } else if (k === 0 && enough) {
          ctx.strokeStyle = INK.badSoft;
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
        }
        if (cell >= 34) {
          ctx.save();
          ctx.font = SMALL;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = share / brightest > 0.45 ? '#0a0a1a' : INK.dim;
          ctx.fillText(share > 0 ? `${(100 * share).toFixed(1)}%` : '0', x + cell / 2, y + cell / 2);
          ctx.restore();
        }
      }
    }
    if (o.highlight && o.highlight[1] > 0) {
      const [t, d] = o.highlight;
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(ox + (d - 1) * cell - 1, oy + t * cell - 1, cell + 2, cell + 2);
    }
  }
  label(ctx, 'rows: trace · columns: determinant', width / 2, 27, INK.muted, 'center', SMALL);
}
