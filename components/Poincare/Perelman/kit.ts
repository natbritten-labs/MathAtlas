'use client';

import { cosineInterpolant, fromProfile, polarProfile, type RicciState } from '@/lib/poincare/ricci';
import { INK, label, type makePlot } from '../shared/canvas';

/** Pieces shared by the three demos of the Perelman lesson. */

type Plot = ReturnType<typeof makePlot>;

/** A rotationally symmetric 3-sphere from polar radii at equally spaced angles from the top pole. */
export function threeSphere(radii: readonly number[], N = 72): RicciState | null {
  const rho = cosineInterpolant(radii);
  const p = rho && polarProfile(rho);
  return p ? fromProfile(2, p.s, p.r, N) : null;
}

/** Log-scale ticks (1, 2, 5 × 10ᵏ) between lo and hi, at most about six of them. */
export function logTicks(lo: number, hi: number): number[] {
  if (!(lo > 0) || !(hi > lo)) return [];
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++)
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** e;
      if (v >= lo && v <= hi) out.push(v);
    }
  if (out.length > 6) return out.filter((v) => /^1/.test(v.toPrecision(1)));
  return out;
}

/** A tick label: short, with a real minus sign. */
export function tickText(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  const s = a >= 1000 ? v.toExponential(0).replace('e+', 'e') : a >= 1 ? String(Math.round(v * 100) / 100) : v.toPrecision(2).replace(/0+$/, '');
  return s.replace(/-/g, '−');
}

/** Draw a plot title in the top-left corner of a plot. */
export function plotTitle(ctx: CanvasRenderingContext2D, plot: Plot, text: string, colour: string = INK.muted) {
  label(ctx, text, plot.left + 6, plot.top + 11, colour);
}

/**
 * Silhouette of a rotationally symmetric 3-sphere laid along a horizontal axis: arclength s across,
 * slice radius ψ up and down. Returns the mapping so callers can draw on top.
 */
export function silhouetteFrame(
  s: ArrayLike<number>,
  psi: ArrayLike<number>,
  box: { x: number; y: number; w: number; h: number }
): { X: (s: number) => number; Y: (r: number) => number; scale: number } {
  const L = s[s.length - 1] - s[0];
  let m = 0;
  for (let i = 0; i < psi.length; i++) m = Math.max(m, psi[i]);
  const scale = Math.min(box.w / Math.max(L, 1e-12), box.h / Math.max(2 * m, 1e-12));
  const x0 = box.x + (box.w - L * scale) / 2;
  const yMid = box.y + box.h / 2;
  return { X: (v) => x0 + (v - s[0]) * scale, Y: (r) => yMid - r * scale, scale };
}
