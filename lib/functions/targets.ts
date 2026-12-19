import { transformed, type Transform } from './transforms';
import type { Fn } from './formula';

/** The lopsided test shape the Moving Graphs demos push around: a steep ramp up, a flat top and a gentler slope down. */
export const FLAG: Fn = (x) => (x < -1 || x > 2 ? 0 : x < 0 ? 2 * (x + 1) : x <= 0.5 ? 2 : (4 / 3) * (2 - x));

/** Curves to match by choosing moves. Each can be reached in a few steps. */
export const TARGETS: readonly Transform[] = [
  { a: 1, b: 1, h: 3, k: -1 },
  { a: -1, b: 1, h: -2, k: 1 },
  { a: 2, b: 1, h: 0, k: -2 },
  { a: 1, b: 0.5, h: 2, k: 0 },
  { a: 1, b: -2, h: 1, k: 1 },
  { a: -0.5, b: 0.5, h: -1, k: 3 },
];

/** The largest gap between two transformed copies of f across the window. */
export function largestGap(f: Fn, s: Transform, t: Transform, lo = -8, hi = 8, n = 640): number {
  let worst = 0;
  const [p, q] = [transformed(f, s), transformed(f, t)];
  for (let i = 0; i <= n; i++) {
    const x = lo + ((hi - lo) * i) / n;
    worst = Math.max(worst, Math.abs(p(x) - q(x)));
  }
  return worst;
}
