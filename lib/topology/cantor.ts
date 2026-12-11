/**
 * The middle-thirds Cantor set: remove the open middle third of [0, 1], then of each piece left,
 * and so on. What is left after n steps is 2ⁿ intervals of length 3⁻ⁿ; what is left for ever is
 * exactly the numbers with a ternary expansion using only the digits 0 and 2.
 */

export const CANTOR_MAX_DEPTH = 12;

/** The 2ⁿ closed intervals left after n steps, as [left, right] pairs. */
export function cantorIntervals(depth: number): [number, number][] {
  const d = Math.max(0, Math.min(CANTOR_MAX_DEPTH, Math.floor(depth)));
  let out: [number, number][] = [[0, 1]];
  for (let k = 0; k < d; k++) {
    const next: [number, number][] = [];
    for (const [a, b] of out) {
      const third = (b - a) / 3;
      next.push([a, a + third], [b - third, b]);
    }
    out = next;
  }
  return out;
}

/** Total length left after n steps: (2/3)ⁿ. */
export const cantorLength = (depth: number) => Math.pow(2 / 3, depth);

export interface TernaryExpansion {
  /** Digits before the repeating block. */
  prefix: number[];
  /** The repeating block (empty if the expansion terminates). */
  period: number[];
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/**
 * The ternary expansion of p/q in [0, 1], exactly, by long division with cycle detection. A number
 * with a terminating expansion is given in its terminating form (1/3 = 0.1).
 */
export function ternaryOfRational(p: number, q: number): TernaryExpansion {
  if (!(q > 0) || p < 0 || p > q || !Number.isInteger(p) || !Number.isInteger(q)) throw new Error('need 0 ≤ p ≤ q, integers');
  if (p === q) return { prefix: [], period: [2] }; // 1 = 0.222…
  const g = gcd(p, q);
  let r = p / g;
  const d = q / g;
  const digits: number[] = [];
  const seen = new Map<number, number>();
  while (r !== 0 && !seen.has(r)) {
    seen.set(r, digits.length);
    r *= 3;
    digits.push(Math.floor(r / d));
    r %= d;
  }
  if (r === 0) return { prefix: digits, period: [] };
  const start = seen.get(r)!;
  return { prefix: digits.slice(0, start), period: digits.slice(start) };
}

/**
 * Is p/q in the Cantor set? It is exactly when it has some ternary expansion without the digit 1.
 * A terminating expansion ending in 1 can be rewritten as …0222…, so a final 1 is allowed.
 */
export function rationalInCantor(p: number, q: number): boolean {
  const { prefix, period } = ternaryOfRational(p, q);
  if (period.length) return !prefix.includes(1) && !period.includes(1);
  const last = prefix.length - 1;
  return prefix.every((dgt, i) => dgt !== 1 || i === last);
}

/** The first `count` ternary digits of x in [0, 1) (floating point), and the step at which x is removed, if any. */
export function ternaryDigits(x: number, count: number): { digits: number[]; removedAt: number | null } {
  const digits: number[] = [];
  let v = Math.max(0, Math.min(1 - 1e-15, x));
  let removedAt: number | null = null;
  for (let k = 0; k < count; k++) {
    v *= 3;
    const dgt = Math.min(2, Math.floor(v));
    digits.push(dgt);
    v -= dgt;
    // A digit 1 means x is in a removed middle third, unless the rest is all zeros (an endpoint).
    if (dgt === 1 && removedAt === null && v > 1e-12) removedAt = k + 1;
  }
  return { digits, removedAt };
}

/**
 * The Cantor function ("devil's staircase") at x: read the ternary digits up to the first 1, turn
 * the 2s into 1s and read the result in binary. Computed to `depth` digits.
 */
export function cantorFunction(x: number, depth = 40): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let v = x;
  let out = 0;
  let place = 0.5;
  for (let k = 0; k < depth; k++) {
    v *= 3;
    const dgt = Math.min(2, Math.floor(v));
    v -= dgt;
    if (dgt === 1) return out + place;
    if (dgt === 2) out += place;
    place /= 2;
  }
  return out;
}
