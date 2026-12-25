/** Limits and integrals: a two-parameter family of blocks, and Fatou's inequality on a few cells. */

/** Blocks of height n^a on [0, n^−b). */
export interface Escape {
  a: number;
  b: number;
}
export const area = ({ a, b }: Escape, n: number) => n ** (a - b);
/** What the integrals do. */
export const areaLimit = ({ a, b }: Escape): 'zero' | 'one' | 'infinite' => (Math.abs(a - b) < 1e-9 ? 'one' : a < b ? 'zero' : 'infinite');
/** What the functions do at almost every point. */
export function pointLimit({ a, b }: Escape): 'zero' | 'one' | 'infinite' {
  if (b > 1e-9) return 'zero';
  return a < -1e-9 ? 'zero' : a > 1e-9 ? 'infinite' : 'one';
}
/** The least ceiling over the whole family, with n allowed to be any number from 1 up. */
export function ceiling({ a, b }: Escape, x: number): number {
  if (x < 0) return 0;
  if (Math.abs(b) < 1e-9) return x < 1 ? (a > 0 ? Infinity : 1) : 0;
  if (b > 0) return x >= 1 ? 0 : a <= 0 ? 1 : x === 0 ? Infinity : x ** (-a / b);
  if (a > 0) return Infinity;
  return x < 1 ? 1 : x ** (-a / b);
}
/** Integral of that ceiling. Infinite unless the ceiling can serve in the dominated convergence theorem. */
export function ceilingArea({ a, b }: Escape): number {
  if (Math.abs(b) < 1e-9) return a > 1e-9 ? Infinity : 1;
  if (b > 0) return a <= 0 ? 1 : a < b - 1e-9 ? b / (b - a) : Infinity;
  return a < b - 1e-9 ? a / (a - b) : Infinity;
}

/** For functions that repeat for ever, the lower limit at a cell is the least value there. */
export function fatou(rows: readonly (readonly number[])[]) {
  const cells = rows[0].length;
  const mean = (r: readonly number[]) => r.reduce((s, v) => s + v, 0) / cells;
  const lowest = Array.from({ length: cells }, (_, i) => Math.min(...rows.map((r) => r[i])));
  const highest = Array.from({ length: cells }, (_, i) => Math.max(...rows.map((r) => r[i])));
  const areas = rows.map(mean);
  return { lowest, highest, areas, inside: mean(lowest), outside: Math.min(...areas), above: mean(highest), aboveOutside: Math.max(...areas) };
}

export type Theorem = 'monotone' | 'fatou' | 'dominated';
export interface Family {
  value(n: number, x: number): number;
  limit(x: number): number;
  /** Integral of the nth member; infinite ones allowed. */
  integral(n: number): number;
  limitIntegral: number;
  /** A ceiling with a finite integral, if there is one. */
  ceiling?(x: number): number;
  /** The least function above every member, where its integral is infinite. */
  leastCeiling?(x: number): number;
  /** Width of the window it is drawn in, and the lowest and highest heights for the nth member. */
  width: number;
  range(n: number): [number, number];
}
/** Each theorem with its hypothesis in force, and with it switched off. */
const fixed = (lo: number, hi: number) => (): [number, number] => [lo, hi];
/** A window that grows in steps, so that a spike of height n always fits and is never lost in it. */
const room = (n: number) => (n <= 6 ? 8 : n <= 13 ? 16 : 36);
export const FAMILIES: Record<Theorem, { kept: Family; dropped: Family }> = {
  monotone: {
    // min(n, 1/√x) climbs to 1/√x, whose integral is 2.
    kept: { value: (n, x) => (x > 0 && x <= 1 ? Math.min(n, 1 / Math.sqrt(x)) : 0), limit: (x) => (x > 0 && x <= 1 ? 1 / Math.sqrt(x) : 0), integral: (n) => 2 - 1 / n, limitIntegral: 2, width: 1, range: fixed(0, 8) },
    // 1 from n onwards: falling, not climbing.
    dropped: { value: (n, x) => (x >= n ? 1 : 0), limit: () => 0, integral: () => Infinity, limitIntegral: 0, width: 32, range: fixed(0, 1.4) },
  },
  fatou: {
    // Blocks of area 1 that alternate between two halves: the limit from below is 0 everywhere.
    kept: { value: (n, x) => (x >= 0 && x < 1 && (x < 0.5) === (n % 2 === 0) ? 2 : 0), limit: () => 0, integral: () => 1, limitIntegral: 0, width: 1, range: fixed(0, 3) },
    dropped: { value: (n, x) => (x >= 0 && x < 1 / n ? -n : 0), limit: () => 0, integral: () => -1, limitIntegral: 0, width: 1, range: (n) => [-room(n), room(n) / 8] },
  },
  dominated: {
    kept: { value: (n, x) => 2 * x ** n, limit: (x) => (x < 1 ? 0 : 2), integral: (n) => 2 / (n + 1), limitIntegral: 0, ceiling: () => 2, width: 1, range: fixed(0, 2.6) },
    dropped: { value: (n, x) => (x > 0 && x < 1 / n ? n : 0), limit: () => 0, integral: () => 1, limitIntegral: 0, leastCeiling: (x) => (x <= 0 ? Infinity : x < 1 ? Math.ceil(1 / x) - 1 : 0), width: 1, range: (n) => [0, room(n)] },
  },
};
