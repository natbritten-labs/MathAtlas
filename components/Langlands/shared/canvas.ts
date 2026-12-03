'use client';

/**
 * Canvas helpers and the colour code for the Langlands Program demos.
 *
 * The module has two sides, and every demo keeps them in the same two colours:
 *  - the arithmetic / Galois side:   INK.galois (amber). Equations, counts of
 *    solutions modulo p, Frobenius, Galois groups and representations.
 *  - the automorphic / analytic side: INK.automorphic (sky). Modular forms,
 *    q-series coefficients, Hecke eigenvalues, automorphic representations.
 *  - the two sides agreeing:          INK.match (emerald)
 *  - a mismatch, a ramified or bad prime: INK.bad (rose)
 *  - the module accent, highlights, the current selection: INK.accent (violet)
 *  - theory curves and exact predictions: INK.truth (slate-200, often dashed)
 *  - conjectural or unproved:         INK.open (slate, dashed)
 *
 * How a prime behaves (how a polynomial factors modulo p, or the cycle type of
 * Frobenius) is coloured with SPLIT_COLOURS, by the number of roots or the
 * factorisation pattern, the same way in every lesson.
 */
import {
  INK as BASE_INK,
  FONT,
  MONO,
  useCanvas,
  useAnimationLoop,
  pointerPos,
  makePlot,
  drawAxes,
  drawCurve,
  disc,
  label,
  superscript,
  type Plot,
} from '@/components/Complexity/shared/canvas';

export { FONT, MONO, useCanvas, useAnimationLoop, pointerPos, makePlot, drawAxes, drawCurve, disc, label, superscript };
export type { Plot };
export { useTrainingLoop as useChunkedLoop } from '@/components/ReinforcementLearning/shared/canvas';

export const INK = {
  background: BASE_INK.background,
  panel: BASE_INK.panel,
  grid: BASE_INK.grid,
  axis: BASE_INK.axis,
  muted: BASE_INK.muted,
  text: BASE_INK.text,
  dim: BASE_INK.dim,
  galois: '#fbbf24',
  galoisSoft: 'rgba(251, 191, 36, 0.25)',
  automorphic: '#38bdf8',
  automorphicSoft: 'rgba(56, 189, 248, 0.25)',
  match: '#34d399',
  matchSoft: 'rgba(52, 211, 153, 0.25)',
  bad: '#fb7185',
  badSoft: 'rgba(251, 113, 133, 0.25)',
  accent: '#a78bfa',
  accentSoft: 'rgba(167, 139, 250, 0.3)',
  truth: '#e2e8f0',
  open: 'rgba(148, 163, 184, 0.8)',
};

/**
 * Colours for how a prime splits, indexed by the number of roots modulo p
 * (equivalently, the number of fixed points of Frobenius): 0, 1, 2, 3, 4+.
 * A prime that splits completely is always the brightest.
 */
const SPLIT_COLOURS = ['#475569', '#38bdf8', '#a78bfa', '#fbbf24', '#f472b6', '#34d399'];

/** Colours for comparing several curves, forms or settings on one chart. */
export const SERIES = ['#38bdf8', '#fbbf24', '#a78bfa', '#f472b6', '#a3e635', '#2dd4bf'];

/** Colour for a factorisation pattern such as [2, 1]: by its number of linear factors. */
export function splitColour(degrees: readonly number[]): string {
  const roots = degrees.filter((d) => d === 1).length;
  if (degrees.length > 0 && roots === degrees.length) return SPLIT_COLOURS[5];
  return SPLIT_COLOURS[Math.min(roots, 4)];
}

/**
 * Domain colouring: hue from the argument, brightness from the modulus (with
 * faint contours at powers of two). Returns [r, g, b] in 0 … 255.
 */
export function domainColour(re: number, im: number): [number, number, number] {
  if (!Number.isFinite(re) || !Number.isFinite(im)) return [255, 255, 255];
  const h = (Math.atan2(im, re) / (2 * Math.PI) + 1) % 1;
  const modulus = Math.hypot(re, im);
  const logm = modulus > 0 ? Math.log2(modulus) : -40;
  const frac = logm - Math.floor(logm);
  const l = 0.32 + 0.22 * frac + 0.12 * Math.tanh(logm / 6);
  const s = 0.85;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}
