import { cantorFunction } from './cantor';

/** Mass spread along [0, 1]: measures made from increasing functions, from splitting rules, and from mixtures. */

// ------------------------------------------------------------------ from an increasing function

export interface Climb {
  /** Rise over each of the equal stretches. */
  rises: readonly number[];
  /** Sudden steps, at a place and of a size. */
  jumps: readonly { at: number; size: number }[];
}
/** F(x), counting a step at x itself; `before` gives the value just before x. */
export function climb({ rises, jumps }: Climb, x: number, before = false): number {
  const n = rises.length;
  let s = 0;
  rises.forEach((r, i) => (s += r * Math.max(0, Math.min(1, x * n - i))));
  for (const j of jumps) if (before ? j.at < x : j.at <= x) s += j.size;
  return s;
}
/** Mass of the closed interval [a, b]. */
export const massBetween = (c: Climb, a: number, b: number) => climb(c, b) - climb(c, a, true);
/** The point below which a share u of the mass lies. */
export function quantile(F: (x: number) => number, u: number): number {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 48; i++) {
    const m = (lo + hi) / 2;
    if (F(m) < u) lo = m;
    else hi = m;
  }
  return hi;
}

// ------------------------------------------------------------------ from a splitting rule

export interface Splits {
  /** Share given to the first half at the top, then at its two halves, then at the four quarters. */
  first: readonly number[];
  /** Share given to the first half at every finer level. */
  rest: number;
}
/** Mass of the dyadic interval number i of 2^level. */
export function dyadicMass(s: Splits, level: number, i: number): number {
  let m = 1;
  for (let k = 0; k < level; k++) {
    const node = i >> (level - k);
    const p = k < 3 ? s.first[2 ** k - 1 + node] : s.rest;
    m *= (i >> (level - k - 1)) & 1 ? 1 - p : p;
  }
  return m;
}
/** Mass to the left of x. */
export function splitMass(s: Splits, x: number, depth = 40): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let [sum, m, node, r] = [0, 1, 0, x];
  for (let k = 0; k < depth; k++) {
    const p = k < 3 ? s.first[2 ** k - 1 + node] : s.rest;
    r *= 2;
    if (r >= 1) {
      sum += m * p;
      m *= 1 - p;
      node = 2 * node + 1;
      r -= 1;
    } else {
      m *= p;
      node = 2 * node;
    }
  }
  return sum + m * r;
}

// ------------------------------------------------------------------ a mixture of the three kinds

export interface Mixture {
  smooth: number;
  cantor: number;
  atom: number;
  /** Where the atom sits. */
  at: number;
}
/** The smooth part has density 1 − cos 2πx. */
export const density = (x: number) => (x < 0 || x > 1 ? 0 : 1 - Math.cos(2 * Math.PI * x));
const smoothMass = (x: number) => {
  const v = Math.max(0, Math.min(1, x));
  return v - Math.sin(2 * Math.PI * v) / (2 * Math.PI);
};
export function mixtureMass(m: Mixture, a: number, b: number): { smooth: number; cantor: number; atom: number; total: number } {
  const smooth = m.smooth * Math.max(0, smoothMass(b) - smoothMass(a));
  const cantor = m.cantor * Math.max(0, cantorFunction(b) - cantorFunction(a));
  const atom = a <= m.at && m.at <= b ? m.atom : 0;
  return { smooth, cantor, atom, total: smooth + cantor + atom };
}

/** A random point of the Cantor measure: every base-three digit is 0 or 2 by the toss of a coin. */
export function cantorSample(rand: () => number): number {
  let [x, w] = [0, 1];
  for (let i = 0; i < 34; i++) {
    w /= 3;
    if (rand() < 0.5) x += 2 * w;
  }
  return x;
}

// ------------------------------------------------------------------ best guesses from partial knowledge

/** Replace every value by the average over its cell. This is the conditional expectation given the cells. */
export function averageOver(values: ArrayLike<number>, cells: ArrayLike<number>): Float64Array {
  const sum = new Map<number, [number, number]>();
  for (let i = 0; i < values.length; i++) {
    const s = sum.get(cells[i]);
    if (s) {
      s[0] += values[i];
      s[1]++;
    } else sum.set(cells[i], [values[i], 1]);
  }
  return Float64Array.from({ length: values.length }, (_, i) => {
    const [t, n] = sum.get(cells[i])!;
    return t / n;
  });
}
export const variance = (v: ArrayLike<number>) => {
  let [s, q] = [0, 0];
  for (let i = 0; i < v.length; i++) s += v[i];
  s /= v.length;
  for (let i = 0; i < v.length; i++) q += (v[i] - s) ** 2;
  return q / v.length;
};
