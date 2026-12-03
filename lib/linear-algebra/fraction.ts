/**
 * Exact rational numbers on BigInt, for elimination and other steps the reader should see without
 * rounding: row-reducing [[2, 1], [1, 3]] shows 5/2, not 2.4999999.
 *
 * A Fraction is always in lowest terms with a positive denominator, so equal values have equal
 * fields. The repo targets ES2017: no BigInt literals.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);

export interface Fraction {
  readonly n: bigint;
  readonly d: bigint;
}

function gcdBig(a: bigint, b: bigint): bigint {
  if (a < ZERO) a = -a;
  if (b < ZERO) b = -b;
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}

/** n/d in lowest terms (d ≠ 0). Accepts integers as numbers or BigInts. */
export function frac(n: number | bigint, d: number | bigint = 1): Fraction {
  let N = typeof n === 'bigint' ? n : BigInt(n);
  let D = typeof d === 'bigint' ? d : BigInt(d);
  if (D === ZERO) throw new RangeError('zero denominator');
  if (D < ZERO) {
    N = -N;
    D = -D;
  }
  const g = gcdBig(N, D);
  return g === ONE || g === ZERO ? { n: N, d: D } : { n: N / g, d: D / g };
}

export const F_ZERO: Fraction = { n: ZERO, d: ONE };
export const F_ONE: Fraction = { n: ONE, d: ONE };

/**
 * The exact fraction nearest a decimal input, for numbers typed or dragged by the reader: integers
 * exactly, otherwise the value rounded to `places` decimals (0.1 becomes 1/10, not a binary float).
 */
export function fromNumber(x: number, places = 6): Fraction {
  if (!Number.isFinite(x)) throw new RangeError('not a finite number');
  if (Number.isInteger(x)) return frac(x);
  const scale = 10 ** places;
  return frac(Math.round(x * scale), scale);
}

export function fAdd(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function fSub(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function fMul(a: Fraction, b: Fraction): Fraction {
  return frac(a.n * b.n, a.d * b.d);
}

/** a / b, or null when b is zero. */
export function fDiv(a: Fraction, b: Fraction): Fraction | null {
  if (b.n === ZERO) return null;
  return frac(a.n * b.d, a.d * b.n);
}

export function fNeg(a: Fraction): Fraction {
  return { n: -a.n, d: a.d };
}

export function fIsZero(a: Fraction): boolean {
  return a.n === ZERO;
}

export function fEquals(a: Fraction, b: Fraction): boolean {
  return a.n === b.n && a.d === b.d;
}

/** −1, 0 or 1 as a < b, a = b, a > b. */
export function fCompare(a: Fraction, b: Fraction): number {
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l < r ? -1 : l > r ? 1 : 0;
}

export function fToNumber(a: Fraction): number {
  return Number(a.n) / Number(a.d);
}

/** "3", "−5/2", "0": minus written as U+2212. */
export function fFormat(a: Fraction): string {
  const neg = a.n < ZERO;
  const n = neg ? -a.n : a.n;
  const body = a.d === ONE ? n.toString() : `${n}/${a.d}`;
  return neg ? `−${body}` : body;
}
