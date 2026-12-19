/**
 * Measuring speed by counting. Small programs that really run and count how often each line
 * executes; the standard growth functions (computed in logarithms so n! and 2ⁿ never overflow);
 * and a fit that picks the growth rate whose ratio to the measured counts is flattest.
 */
import { runSort } from './sorting';
import { makeArray } from './random';

export interface CountedProgram {
  id: string;
  name: string;
  /** The program as pseudocode, one entry per line. */
  lines: string[];
  /** Index of the line whose count is taken as "the" operation count. */
  basic: number;
  /** Largest n the demo lets it run on. */
  maxN: number;
  /** Run on an input of size n and return how many times each line ran. */
  run: (n: number) => number[];
}

/** A deterministic list of n distinct-ish integers for the programs to chew on. */
function data(n: number): number[] {
  const out: number[] = [];
  let s = 12345;
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) % 2147483648;
    out.push((s % 2001) - 1000);
  }
  return out;
}

export const PROGRAMS: readonly CountedProgram[] = [
  {
    id: 'sum',
    name: 'Add up a list',
    lines: ['total ← 0', 'for each x in the list:', '    total ← total + x', 'return total'],
    basic: 2,
    maxN: 1_000_000,
    run: (n) => {
      const a = data(n);
      const c = [1, 0, 0, 1];
      let total = 0;
      for (const x of a) {
        c[1]++;
        total += x;
        c[2]++;
      }
      void total;
      return c;
    },
  },
  {
    id: 'search',
    name: 'Binary search (missing item)',
    lines: ['lo ← 0, hi ← n − 1', 'while lo ≤ hi:', '    mid ← ⌊(lo + hi) / 2⌋; compare', '    move lo or hi past mid', 'return not found'],
    basic: 2,
    maxN: 1_000_000,
    run: (n) => {
      const c = [1, 0, 0, 0, 1];
      // A sorted list 0, 2, 4, … searched for an odd number larger than all of it: the worst case.
      let lo = 0;
      let hi = n - 1;
      const target = 2 * n + 1;
      while (lo <= hi) {
        c[1]++;
        const mid = (lo + hi) >>> 1;
        c[2]++;
        if (2 * mid < target) lo = mid + 1;
        else hi = mid - 1;
        c[3]++;
      }
      c[1]++;
      return c;
    },
  },
  {
    id: 'pairs',
    name: 'Closest pair of numbers (all pairs)',
    lines: ['best ← ∞', 'for i from 1 to n:', '    for j from i + 1 to n:', '        best ← min(best, |a[i] − a[j]|)', 'return best'],
    basic: 3,
    maxN: 3000,
    run: (n) => {
      const a = data(n);
      const c = [1, 0, 0, 0, 1];
      let best = Infinity;
      for (let i = 0; i < n; i++) {
        c[1]++;
        for (let j = i + 1; j < n; j++) {
          c[2]++;
          const d = Math.abs(a[i] - a[j]);
          if (d < best) best = d;
          c[3]++;
        }
      }
      void best;
      return c;
    },
  },
  {
    id: 'merge',
    name: 'Merge sort (comparisons)',
    lines: ['split the list in half', 'sort each half (the same way)', 'merge: compare the two front items, take the smaller', 'return the merged list'],
    basic: 2,
    maxN: 200_000,
    run: (n) => {
      const r = runSort('merge', makeArray(n, 'random', 7));
      // A list of size n makes n − 1 splits (one per call on two or more items) and 2n − 1 calls in all.
      const splits = Math.max(0, n - 1);
      return [splits, splits, r.comparisons, Math.max(0, 2 * n - 1)];
    },
  },
  {
    id: 'triples',
    name: 'Triples that sum to zero (all triples)',
    lines: ['count ← 0', 'for i from 1 to n:', '    for j from i + 1 to n:', '        for k from j + 1 to n:', '            if a[i] + a[j] + a[k] = 0: count ← count + 1', 'return count'],
    basic: 4,
    maxN: 400,
    run: (n) => {
      const a = data(n);
      const c = [1, 0, 0, 0, 0, 1];
      let count = 0;
      for (let i = 0; i < n; i++) {
        c[1]++;
        for (let j = i + 1; j < n; j++) {
          c[2]++;
          for (let k = j + 1; k < n; k++) {
            c[3]++;
            if (a[i] + a[j] + a[k] === 0) count++;
            c[4]++;
          }
        }
      }
      void count;
      return c;
    },
  },
  {
    id: 'subsets',
    name: 'Subset that sums to zero (all subsets)',
    lines: ['for each of the 2ⁿ subsets:', '    add up the subset', '    if the sum is 0 (and the subset is not empty): found', 'return found'],
    basic: 0,
    maxN: 18,
    run: (n) => {
      // Positive numbers, so no subset sums to zero and every subset is tried.
      const a = data(n).map((x) => Math.abs(x) + 1);
      const total = 2 ** n;
      let adds = 0;
      for (let mask = 0; mask < total; mask++) {
        let s = 0;
        for (let i = 0; i < n; i++) if (mask & (1 << i)) {
          s += a[i];
          adds++;
        }
        void s;
      }
      return [total, adds, total, 1];
    },
  },
];

export interface GrowthModel {
  id: string;
  label: string;
  /** log₁₀ of the function at n (n ≥ 1). */
  log10: (n: number) => number;
}

/** log₁₀(n!) by summing logs (exact enough for n up to a few million). */
export function log10Factorial(n: number): number {
  let s = 0;
  for (let k = 2; k <= n; k++) s += Math.log10(k);
  return s;
}

const L2 = (n: number) => Math.log2(Math.max(2, n));

export const GROWTH_MODELS: readonly GrowthModel[] = [
  { id: '1', label: '1', log10: () => 0 },
  { id: 'log', label: 'log n', log10: (n) => Math.log10(L2(n)) },
  { id: 'sqrt', label: '√n', log10: (n) => 0.5 * Math.log10(n) },
  { id: 'n', label: 'n', log10: (n) => Math.log10(n) },
  { id: 'nlogn', label: 'n log n', log10: (n) => Math.log10(n) + Math.log10(L2(n)) },
  { id: 'n2', label: 'n²', log10: (n) => 2 * Math.log10(n) },
  { id: 'n3', label: 'n³', log10: (n) => 3 * Math.log10(n) },
  { id: '2n', label: '2ⁿ', log10: (n) => n * Math.LOG10E * Math.LN2 },
  { id: 'nfact', label: 'n!', log10: (n) => log10Factorial(Math.floor(n)) },
];

export function growthModel(id: string): GrowthModel {
  const m = GROWTH_MODELS.find((g) => g.id === id);
  if (!m) throw new Error(`unknown growth model ${id}`);
  return m;
}

/**
 * The largest whole n with f(n) ≤ budget, found by doubling then bisection on log₁₀ f. Returns
 * Infinity for a constant f within budget, and caps the search at 10¹⁵.
 */
export function largestSizeWithin(model: GrowthModel, budget: number): number {
  const lb = Math.log10(budget);
  if (model.id === '1') return lb >= 0 ? Infinity : 0;
  const ok = (n: number) => model.log10(n) <= lb;
  if (!ok(1)) return 0;
  let hi = 2;
  while (ok(hi) && hi < 1e15) hi *= 2;
  if (ok(hi)) return hi;
  let lo = hi / 2;
  // Factorial is evaluated by summation, so keep its search small.
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

export interface FitResult {
  model: GrowthModel;
  /** Spread (standard deviation) of log₁₀(count / model) over the points used. */
  spread: number;
  /** count ≈ constant × model(n). */
  constant: number;
}

/**
 * Rank the growth models by how flat count / model(n) is across the measured points (using the
 * larger half of them, where lower-order terms matter least). Points need n ≥ 2 and count > 0.
 */
export function fitGrowth(points: readonly { n: number; count: number }[], candidates: readonly GrowthModel[] = GROWTH_MODELS): FitResult[] {
  const usable = points.filter((p) => p.n >= 2 && p.count > 0 && Number.isFinite(p.count)).sort((a, b) => a.n - b.n);
  if (usable.length < 2) return [];
  const tail = usable.slice(Math.floor(usable.length / 2));
  const pts = tail.length >= 2 ? tail : usable;
  return candidates
    .map((model) => {
      const r = pts.map((p) => Math.log10(p.count) - model.log10(p.n));
      const mean = r.reduce((s, v) => s + v, 0) / r.length;
      const spread = Math.sqrt(r.reduce((s, v) => s + (v - mean) ** 2, 0) / r.length);
      return { model, spread, constant: 10 ** mean };
    })
    .sort((a, b) => a.spread - b.spread);
}

/** Least-squares slope of log count against log n: the exponent k if count ≈ c·nᵏ. */
export function logLogSlope(points: readonly { n: number; count: number }[]): number {
  const pts = points.filter((p) => p.n > 0 && p.count > 0);
  if (pts.length < 2) return NaN;
  const xs = pts.map((p) => Math.log(p.n));
  const ys = pts.map((p) => Math.log(p.count));
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
  const my = ys.reduce((s, v) => s + v, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  return den === 0 ? NaN : num / den;
}
