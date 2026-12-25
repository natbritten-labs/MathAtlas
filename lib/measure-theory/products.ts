import { gamma } from './norms';

/** Double integrals taken slice by slice, a ledger whose two totals differ, and balls in any dimension. */

/** Entry in row i and column j of the ledger: 1 on the diagonal, −1 just after it, 0 elsewhere. */
export const ledger = (i: number, j: number) => (i === j ? 1 : j === i + 1 ? -1 : 0);
/** Sum of the first `rows` rows and `cols` columns. */
export function blockSum(rows: number, cols: number): number {
  let s = 0;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) s += ledger(i, j);
  return s;
}

/** Hills over the unit square, as a sum of round bumps. */
export interface Hill {
  x: number;
  y: number;
  height: number;
  spread: number;
}
export const land = (hills: readonly Hill[], x: number, y: number) => hills.reduce((s, h) => s + h.height * Math.exp(-((x - h.x) ** 2 + (y - h.y) ** 2) / (2 * h.spread ** 2)), 0);

/** Simpson's rule on n (even) steps. */
export function simpson(f: (t: number) => number, a: number, b: number, n = 80): number {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
/** Area of the slice at x = t, or at y = t. */
export const sliceArea = (f: (x: number, y: number) => number, t: number, across: 'x' | 'y') => simpson((s) => (across === 'x' ? f(t, s) : f(s, t)), 0, 1);

/** The volume of the ball of radius 1 in n dimensions; n need not be whole. */
export const ballVolume = (n: number) => Math.PI ** (n / 2) / gamma(n / 2 + 1);
/** Share of the enclosing cube that the ball fills. */
export const cubeShare = (n: number) => ballVolume(n) / 2 ** n;
/** Share of the n-ball between heights −cap and cap. With t = sin u the slices become powers of a cosine. */
export function bandShare(n: number, cap: number): number {
  const slice = (u: number) => Math.max(0, Math.cos(u)) ** n;
  return simpson(slice, 0, Math.asin(cap), 200) / simpson(slice, 0, Math.PI / 2, 200);
}
/** Volume of the slice of the n-ball at height t, one dimension lower. */
export const ballSlice = (n: number, t: number) => (Math.abs(t) >= 1 ? 0 : ballVolume(n - 1) * (1 - t * t) ** ((n - 1) / 2));
