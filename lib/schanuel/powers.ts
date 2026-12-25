/** Powers of algebraic numbers, rational points on curves, and sums of exponentials with chosen zeros. */
import { algKey, algText, isRational, isReal } from './algebraic';
import { asAlg, type Num } from './tower';
import { ratNumber } from './rational';

export interface PowerVerdict {
  kind: 'trivial' | 'algebraic' | 'transcendental' | 'silent';
  /** For a rational exponent p/q: how many different values there are. */
  values: number | null;
}
/** What the Gelfond–Schneider theorem says about a^b, all of whose values are exp(b · log a). */
export function gelfondSchneider(a: Num, b: Num): PowerVerdict {
  const [x, y] = [asAlg(a), asAlg(b)];
  if (!x || !y) return { kind: 'silent', values: null };
  const [p, q] = [isRational(x), isRational(y)];
  if (p && (p.n === BigInt(0) || ratNumber(p) === 1)) return { kind: 'trivial', values: null };
  if (q) return { kind: 'algebraic', values: Number(q.d) };
  return { kind: 'transcendental', values: null };
}
export const describeAlgebraic = (a: Num): string | null => {
  const x = asAlg(a);
  return x && algKey(x) ? `${isRational(x) ? 'rational' : 'algebraic, irrational'}${isReal(x) ? '' : ' and not real'}` : null;
};
export { algText };

/* ------------------------------------------------------------ rational points */

export interface Curve {
  id: string;
  label: string;
  kind: 'algebraic' | 'transcendental';
  y: (x: number) => number;
  /** Fractions p/q whose image is a fraction too, with the top and bottom of the image, or null. */
  image: (p: number, q: number) => [number, number] | null;
  x: readonly [number, number];
  yRange: readonly [number, number];
}
const isqrt = (n: number) => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : -1;
};
export const CURVES: readonly Curve[] = [
  { id: 'exp', label: 'y = e^x', kind: 'transcendental', y: Math.exp, image: (p) => (p === 0 ? [1, 1] : null), x: [-2, 2], yRange: [0, 4] },
  { id: 'two', label: 'y = 2^x', kind: 'transcendental', y: (x) => 2 ** x, image: (p, q) => (q !== 1 ? null : p >= 0 ? [2 ** p, 1] : [1, 2 ** -p]), x: [-2, 2], yRange: [0, 4] },
  { id: 'square', label: 'y = x^2', kind: 'algebraic', y: (x) => x * x, image: (p, q) => [p * p, q * q], x: [-2, 2], yRange: [0, 4] },
  { id: 'circle', label: 'half circle', kind: 'algebraic', y: (x) => Math.sqrt(4 - x * x), image: (p, q) => {
    const r = isqrt(4 * q * q - p * p);
    return r < 0 ? null : [r, q];
  }, x: [-2, 2], yRange: [0, 4] },
];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** All points of the curve, for x in its window, whose coordinates are fractions with top and bottom at most `height`. */
export function curvePoints(c: Curve, height: number): { p: number; q: number; r: number; s: number }[] {
  const out: { p: number; q: number; r: number; s: number }[] = [];
  for (let q = 1; q <= height; q++) {
    for (let p = Math.max(-height, Math.ceil(c.x[0] * q)); p <= Math.min(height, Math.floor(c.x[1] * q)); p++) {
      if (gcd(p, q) !== 1) continue;
      const im = c.image(p, q);
      if (!im) continue;
      const g = gcd(im[0], im[1]) || 1;
      const [r, s] = [im[0] / g, im[1] / g];
      if (Math.abs(r) <= height && s <= height) out.push({ p, q, r, s });
    }
  }
  return out;
}
/** The number of points with rational coordinates of this height in the square window, on the curve or not. */
export function gridPoints(height: number): { x: number; y: number }[] {
  const line = (lo: number, hi: number) => {
    const v: number[] = [];
    for (let q = 1; q <= height; q++) for (let p = Math.max(-height, lo * q); p <= Math.min(height, hi * q); p++) if (gcd(p, q) === 1) v.push(p / q);
    return v;
  };
  const [xs, ys] = [line(-2, 2), line(0, 4)];
  return xs.flatMap((x) => ys.map((y) => ({ x, y })));
}

/* ------------------------------------------------------------ sums of exponentials */

/** Coefficients of a sum Σ cₖ exp(wₖ x) that vanishes at each of the given places, one fewer than the terms. */
export function throughZeros(rates: readonly number[], zeros: readonly number[]): number[] {
  const n = rates.length;
  // Scale each term by its largest value on the places used, so that the elimination is well behaved.
  const scale = rates.map((w) => Math.max(...zeros.map((x) => w * x), 0));
  const m = zeros.map((x) => rates.map((w, k) => Math.exp(w * x - scale[k])));
  const free = Array.from({ length: n }, (_, k) => k);
  for (let i = 0; i < n - 1; i++) {
    let [bi, bj] = [i, i];
    for (let r = i; r < n - 1; r++) for (let c = i; c < n; c++) if (Math.abs(m[r][c]) > Math.abs(m[bi][bj])) [bi, bj] = [r, c];
    [m[i], m[bi]] = [m[bi], m[i]];
    for (const row of m) [row[i], row[bj]] = [row[bj], row[i]];
    [free[i], free[bj]] = [free[bj], free[i]];
    for (let r = 0; r < n - 1; r++) {
      if (r === i) continue;
      const f = m[r][i] / m[i][i];
      for (let c = i; c < n; c++) m[r][c] -= f * m[i][c];
    }
  }
  const out = Array<number>(n).fill(0);
  out[free[n - 1]] = 1;
  for (let i = 0; i < n - 1; i++) out[free[i]] = -m[i][n - 1] / m[i][i];
  return out.map((c, k) => c * Math.exp(-scale[k]));
}
