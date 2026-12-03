/**
 * Shared pieces of the "Bowls and saddles" demo: the region drawn, the vertical scale of the 3D
 * surface, and the contour levels (the same in the 3D scene and on the contour board).
 */
import type { Matrix } from '@/lib/linear-algebra/dense';
import { spectral } from '@/lib/linear-algebra/quadratic-forms';

/** The surface and the board cover the square |x|, |y| ≤ HALF. */
export const HALF = 1.5;

/** Heights in the 3D scene are xᵀAx times this, so steep forms stay on screen. */
export const Z_SCALE = 0.3;

/** The surface is clipped to |z| ≤ this (only the steepest slider settings reach it). */
export const Z_CLIP = 4.2;

/** The largest |xᵀAx| on the square: at a corner direction, at most max|λ| × 2·HALF². */
export function maxHeight(a: Matrix): number {
  const sp = spectral(a);
  const big = sp ? Math.max(...sp.values.map(Math.abs)) : 0;
  return big * 2 * HALF * HALF;
}

/** A round step close to `x`: 1, 2 or 5 times a power of ten. */
function niceStep(x: number): number {
  if (!(x > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(x));
  const m = x / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

/** Contour levels ±Δ, ±2Δ, … up to the largest height on the square (no level 0: it is drawn separately). */
export function contourLevels(a: Matrix): number[] {
  const top = maxHeight(a);
  if (top < 1e-9) return [];
  const step = niceStep(top / 8);
  const levels: number[] = [];
  for (let k = 1; k * step < top && k <= 20; k++) levels.push(k * step, -k * step);
  return levels;
}

/**
 * The directions along which xᵀAx = 0, for a 2×2 form with eigenvalues λ₁ ≥ λ₂ and unit eigenvectors
 * q₁, q₂: the two crossing lines of a saddle, the floor line of a trough or ridge, none for a bowl or a
 * dome (and none for the zero form, which is zero everywhere).
 */
export function zeroDirections(values: readonly [number, number], q1: readonly number[], q2: readonly number[]): [number, number][] {
  const [l1, l2] = values;
  if (l1 > 0 && l2 < 0) {
    const s = Math.sqrt(l1 / -l2);
    return [1, -1].map((sign) => {
      const v: [number, number] = [q1[0] + sign * s * q2[0], q1[1] + sign * s * q2[1]];
      const r = Math.hypot(v[0], v[1]);
      return [v[0] / r, v[1] / r] as [number, number];
    });
  }
  if (l1 === 0 && l2 === 0) return [];
  if (l2 === 0) return [[q2[0], q2[1]]];
  if (l1 === 0) return [[q1[0], q1[1]]];
  return [];
}
