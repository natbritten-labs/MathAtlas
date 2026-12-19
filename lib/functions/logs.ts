import { superscript } from './format';

/** Logarithms: the power question, Briggs's square roots, and multiplying with a table. */

export const logBase = (base: number, x: number) => {
  // Math.log10 and Math.log2 are exact at powers of their base.
  if (base === 10) return Math.log10(x);
  if (base === 2) return Math.log2(x);
  return Math.log(x) / Math.log(base);
};

/** x written as m × 10^e with 1 ≤ m < 10. */
export function scientific(x: number): { m: number; e: number } {
  let e = Math.floor(Math.log10(x));
  let m = x / 10 ** e;
  if (m >= 10) {
    m /= 10;
    e++;
  } else if (m < 1) {
    m *= 10;
    e--;
  }
  return { m, e };
}

/** The integer square root of a BigInt, by Newton's method. */
export function isqrt(n: bigint): bigint {
  if (n < BigInt(2)) return n;
  let x = BigInt(1) << BigInt((n.toString(2).length + 1) >> 1);
  for (;;) {
    const y = (x + n / x) >> BigInt(1);
    if (y >= x) return x;
    x = y;
  }
}

const DIGITS = 40;
const ONE = BigInt(10) ** BigInt(DIGITS);

export interface BriggsStep {
  k: number;
  /** x and 10 after k square roots. */
  x: number;
  ten: number;
  /** (root of x − 1)/(root of 10 − 1), which tends to log₁₀ x. */
  estimate: number;
}

/**
 * Briggs's method for log₁₀ x. Take square roots until the number is 1 plus a tiny amount; down there
 * logarithms are proportional to that amount, so comparing with the same roots of 10 gives the answer.
 * Works in 40-digit whole numbers, because the tiny amounts lose all their digits in ordinary
 * floating point. `x` is a whole number from 2 up.
 */
export function briggs(x: number, roots: number): BriggsStep[] {
  let a = BigInt(Math.round(x)) * ONE;
  let b = BigInt(10) * ONE;
  const out: BriggsStep[] = [];
  for (let k = 0; k <= roots; k++) {
    if (k > 0) {
      a = isqrt(a * ONE);
      b = isqrt(b * ONE);
    }
    const ratio = Number(((a - ONE) * ONE) / (b - ONE)) / Number(ONE);
    out.push({ k, x: Number(a) / Number(ONE), ten: Number(b) / Number(ONE), estimate: ratio });
  }
  return out;
}

export interface TableProduct {
  logA: number;
  logB: number;
  sum: number;
  /** 10 to the fractional part of the sum, then the power of ten put back. */
  product: number;
  exact: number;
  text: string;
}

/** Multiply the way a table of `places`-figure logarithms does it: look up, add, look back. */
export function multiplyByTable(a: number, b: number, places: number): TableProduct {
  const round = (v: number) => Number(v.toFixed(places));
  const logA = round(Math.log10(a));
  const logB = round(Math.log10(b));
  const sum = round(logA + logB);
  const whole = Math.floor(sum);
  const mantissa = Number((10 ** (sum - whole)).toPrecision(places));
  return { logA, logB, sum, product: mantissa * 10 ** whole, exact: a * b, text: `${mantissa} × 10${superscript(whole)}` };
}
