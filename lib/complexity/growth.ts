/**
 * Polynomial against exponential growth, done in log space so that 2ⁿ, n!
 * and n¹⁰ never overflow: every cost function is given as log₂ of the number
 * of steps it takes on an input of size n.
 */

export interface CostFunction {
  id: string;
  label: string;
  polynomial: boolean;
  /** log₂ of the step count at input size n ≥ 1. */
  log2: (n: number) => number;
}

/** log₂(n!) — exact sum for small n, Stirling’s series beyond. */
export function log2Factorial(n: number): number {
  if (n < 2) return 0;
  if (n <= 256 && Number.isInteger(n)) {
    let s = 0;
    for (let k = 2; k <= n; k++) s += Math.log2(k);
    return s;
  }
  // ln Γ(n+1) ≈ n ln n − n + ½ ln(2πn) + 1/(12n) − 1/(360n³)
  const ln = n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + 1 / (12 * n) - 1 / (360 * n ** 3);
  return ln / Math.LN2;
}

export const COST_FUNCTIONS: CostFunction[] = [
  { id: 'n', label: 'n', polynomial: true, log2: (n) => Math.log2(n) },
  { id: 'nlogn', label: 'n log n', polynomial: true, log2: (n) => (n <= 1 ? -Infinity : Math.log2(n) + Math.log2(Math.log2(n))) },
  { id: 'n2', label: 'n²', polynomial: true, log2: (n) => 2 * Math.log2(n) },
  { id: 'n3', label: 'n³', polynomial: true, log2: (n) => 3 * Math.log2(n) },
  { id: 'n10', label: 'n¹⁰', polynomial: true, log2: (n) => 10 * Math.log2(n) },
  { id: 'ppsz', label: '1.307ⁿ', polynomial: false, log2: (n) => n * Math.log2(1.307) },
  { id: 'exp2', label: '2ⁿ', polynomial: false, log2: (n) => n },
  { id: 'fact', label: 'n!', polynomial: false, log2: log2Factorial },
];

const EPS = 1e-12;

/**
 * The largest integer n ≥ 1 with cost(n) ≤ budget, where both are given as
 * log₂ of a step count. Assumes the cost is non-decreasing in n. Returns 0 if
 * even n = 1 is over budget. Finds an upper bound by doubling, then bisects;
 * beyond 2⁵³ the answer is only as precise as a double.
 */
export function largestSolvable(log2Cost: (n: number) => number, log2Budget: number): number {
  const fits = (n: number) => log2Cost(n) <= log2Budget + EPS * Math.max(1, Math.abs(log2Budget));
  if (!fits(1)) return 0;
  let lo = 1;
  let hi = 2;
  while (fits(hi)) {
    lo = hi;
    hi *= 2;
    if (!Number.isFinite(hi)) return lo;
  }
  // invariant: fits(lo), !fits(hi)
  while (hi - lo > 1 && hi / lo - 1 > 1e-15) {
    const mid = Math.floor(lo + (hi - lo) / 2);
    if (mid <= lo || mid >= hi) break;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Largest n solvable in `seconds` on a machine doing `stepsPerSecond` steps. */
export function largestSolvableIn(cost: CostFunction, seconds: number, stepsPerSecond: number): number {
  return largestSolvable(cost.log2, Math.log2(seconds) + Math.log2(stepsPerSecond));
}

const MINUTE = 60;
export const HOUR = 3600;
export const DAY = 86400;
export const YEAR = 365.25 * DAY;
/** The age of the universe, about 13.8 billion years, in seconds. */
export const UNIVERSE = 13.8e9 * YEAR;

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (i: number) =>
  String(i)
    .split('')
    .map((d) => (d === '-' ? '⁻' : SUP[Number(d)]))
    .join('');

/** A human-readable duration: “340 ms”, “2.5 hours”, “41 × age of universe”. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '—';
  if (seconds < 1e-6) return `${Math.max(1, Math.round(seconds * 1e9))} ns`;
  if (seconds < 1e-3) return `${Math.round(seconds * 1e6)} µs`;
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  const fmt = (v: number) => (v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US'));
  if (seconds < MINUTE) return `${fmt(seconds)} s`;
  if (seconds < HOUR) return `${fmt(seconds / MINUTE)} min`;
  if (seconds < DAY) return `${fmt(seconds / HOUR)} hours`;
  if (seconds < YEAR) return `${fmt(seconds / DAY)} days`;
  if (seconds < 1e6 * YEAR) return `${fmt(seconds / YEAR)} years`;
  if (seconds < 0.1 * UNIVERSE) {
    const y = seconds / YEAR;
    const e = Math.floor(Math.log10(y));
    return `${(y / 10 ** e).toFixed(1)} × 10${sup(e)} years`;
  }
  const u = seconds / UNIVERSE;
  if (u < 1000) return `${fmt(u)} × age of universe`;
  const e = Math.floor(Math.log10(u));
  return `${(u / 10 ** e).toFixed(1)} × 10${sup(e)} × age of universe`;
}

/** A large count compactly: 31,622 → “31,622”; 4.4e26 → “4.4 × 10²⁶”. */
export function formatCount(x: number): string {
  if (!Number.isFinite(x)) return '∞';
  if (x < 1e7) return Math.round(x).toLocaleString('en-US');
  const e = Math.floor(Math.log10(x));
  const m = x / 10 ** e;
  return `${m.toFixed(1)} × 10${sup(e)}`;
}
