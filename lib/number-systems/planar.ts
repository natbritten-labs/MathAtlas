/** Numbers a + bi in the plane when i² = p + qi, for any choice of p and q. */
export type Pt = readonly [number, number];
export interface Rule { p: number; q: number }

export const mulBy = ({ p, q }: Rule, [a, b]: Pt, [c, d]: Pt): Pt => [a * c + b * d * p, a * d + b * c + b * d * q];
/** The size that multiplies: N(xy) = N(x) N(y). It is the determinant of "multiply by a + bi". */
export const normOf = ({ p, q }: Rule, [a, b]: Pt): number => a * a + a * b * q - b * b * p;
export const discriminant = ({ p, q }: Rule): number => q * q + 4 * p;
export type Kind = 'complex' | 'dual' | 'split';
export const EDGE = 1e-9;
export const kindOf = (r: Rule): Kind => {
  const d = discriminant(r);
  return Math.abs(d) < EDGE ? 'dual' : d < 0 ? 'complex' : 'split';
};
/** Directions (a, b) of length 1 whose norm is zero: the numbers without an inverse. */
export function dead(r: Rule): Pt[] {
  if (kindOf(r) === 'complex') return [];
  // N(a, 1) = a² + qa − p = 0
  const root = Math.sqrt(Math.max(0, discriminant(r)));
  const as = root < EDGE ? [0 - r.q / 2] : [(-r.q + root) / 2, (-r.q - root) / 2];
  return as.map((a): Pt => { const l = Math.hypot(a, 1); return [a / l, 1 / l]; });
}
/** For numbers u and v on two different dead lines the product is exactly zero; on the dual line u·u is. */
export function deadPair(r: Rule): [Pt, Pt] | null {
  const lines = dead(r);
  if (!lines.length) return null;
  return lines.length === 1 ? [lines[0], lines[0]] : [lines[0], lines[1]];
}
export function invertBy(r: Rule, x: Pt): Pt | null {
  const n = normOf(r, x);
  if (Math.abs(n) < EDGE) return null;
  // The conjugate of a + bi is a + qb − bi.
  return [(x[0] + r.q * x[1]) / n, -x[1] / n];
}
/** The curve N = 1, in pieces, as far as `reach`. */
export function unitCurve(r: Rule, reach: number, steps = 240): Pt[][] {
  const pieces: Pt[][] = [];
  let run: Pt[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = (2 * Math.PI * k) / steps;
    const d: Pt = [Math.cos(t), Math.sin(t)];
    const n = normOf(r, d);
    const s = n > 1e-12 ? 1 / Math.sqrt(n) : Infinity;
    if (s <= reach) run.push([s * d[0], s * d[1]]);
    else if (run.length) { pieces.push(run); run = []; }
  }
  if (run.length) pieces.push(run);
  return pieces;
}
/** cos and sin of the three worlds: the number of size 1 that `t` turns, slides or squeezes by, for i² = −1, 0, 1. */
export function turnOf(square: -1 | 0 | 1, t: number): Pt {
  return square < 0 ? [Math.cos(t), Math.sin(t)] : square === 0 ? [1, t] : [Math.cosh(t), Math.sinh(t)];
}
