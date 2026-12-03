/**
 * Exact rational numbers on BigInt, for points on elliptic curves.
 *
 * The coordinates of rational points grow fast: doubling a point roughly
 * quadruples the number of digits, so fixed-precision floats lose them after a
 * few steps. A `Q` is always in lowest terms with a positive denominator, so
 * equality is equality of fields and `digits` measures the true size.
 *
 * The repo targets ES2017, so there are no BigInt literals: constants are made
 * with BigInt(…) once, here.
 */

export interface Q {
  readonly num: bigint;
  readonly den: bigint;
}

const ZERO_N = BigInt(0);
const ONE_N = BigInt(1);

export function abs(n: bigint): bigint {
  return n < ZERO_N ? -n : n;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = abs(a);
  let y = abs(b);
  while (y !== ZERO_N) {
    const r = x % y;
    x = y;
    y = r;
  }
  return x;
}

/** The fraction num/den in lowest terms. Throws on a zero denominator. */
export function q(num: bigint | number, den: bigint | number = 1): Q {
  let n = typeof num === 'number' ? BigInt(num) : num;
  let d = typeof den === 'number' ? BigInt(den) : den;
  if (d === ZERO_N) throw new Error('Zero denominator');
  if (d < ZERO_N) {
    n = -n;
    d = -d;
  }
  const g = gcdBig(n, d);
  if (g > ONE_N) {
    n /= g;
    d /= g;
  }
  return { num: n, den: d };
}



export function add(a: Q, b: Q): Q {
  return q(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function sub(a: Q, b: Q): Q {
  return q(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mul(a: Q, b: Q): Q {
  return q(a.num * b.num, a.den * b.den);
}

export function div(a: Q, b: Q): Q {
  if (b.num === ZERO_N) throw new Error('Division by zero');
  return q(a.num * b.den, a.den * b.num);
}

export function neg(a: Q): Q {
  return { num: -a.num, den: a.den };
}

/** a·k for a whole number k. */
export function scale(a: Q, k: number): Q {
  return q(a.num * BigInt(k), a.den);
}

export function isZero(a: Q): boolean {
  return a.num === ZERO_N;
}

export function eq(a: Q, b: Q): boolean {
  return a.num === b.num && a.den === b.den;
}

export function isInteger(a: Q): boolean {
  return a.den === ONE_N;
}

export function sign(a: Q): -1 | 0 | 1 {
  return a.num < ZERO_N ? -1 : a.num > ZERO_N ? 1 : 0;
}

/** Natural log of |n| for a BigInt of any size (n ≠ 0). */
export function logAbs(n: bigint): number {
  const s = abs(n).toString();
  if (s.length <= 15) return Math.log(Number(s));
  // Keep 15 leading digits: log(m · 10^k) = log m + k log 10.
  return Math.log(Number(s.slice(0, 15))) + (s.length - 15) * Math.LN10;
}

/** The value as a float; finite even when numerator and denominator overflow a double. */
export function toNumber(a: Q): number {
  if (a.num === ZERO_N) return 0;
  const n = Number(a.num);
  const d = Number(a.den);
  if (Number.isFinite(n) && Number.isFinite(d)) return n / d;
  const s = a.num < ZERO_N ? -1 : 1;
  return s * Math.exp(logAbs(a.num) - logAbs(a.den));
}

/** Number of decimal digits of |n| (1 for zero). */
export function digitCount(n: bigint): number {
  return abs(n).toString().length;
}

/** The naive (Weil) height log max(|num|, den). */
export function naiveHeight(a: Q): number {
  const n = abs(a.num);
  return n > a.den ? logAbs(n) : logAbs(a.den);
}

/** p-adic valuation of a non-zero BigInt (Infinity for zero). */
export function valuation(n: bigint, p: number): number {
  if (n === ZERO_N) return Infinity;
  const P = BigInt(p);
  let m = abs(n);
  let v = 0;
  while (m % P === ZERO_N) {
    m /= P;
    v++;
  }
  return v;
}

/** p-adic valuation of a rational (Infinity for zero). */
export function valuationQ(a: Q, p: number): number {
  if (a.num === ZERO_N) return Infinity;
  return valuation(a.num, p) - valuation(a.den, p);
}

/** Exact square root of a non-negative BigInt, or null if it is not a perfect square. */
export function sqrtExact(n: bigint): bigint | null {
  if (n < ZERO_N) return null;
  if (n < BigInt(2)) return n;
  // Newton's method from a float estimate, corrected to the floor.
  const approx = Number(n);
  let x = Number.isFinite(approx)
    ? BigInt(Math.floor(Math.sqrt(approx)))
    : ONE_N << BigInt(Math.ceil(n.toString(2).length / 2)); // above the root; Newton comes down
  if (x === ZERO_N) x = ONE_N;
  for (;;) {
    const y = (x + n / x) >> ONE_N;
    if (abs(y - x) <= ONE_N) {
      x = y;
      break;
    }
    x = y;
  }
  while (x * x > n) x -= ONE_N;
  while ((x + ONE_N) * (x + ONE_N) <= n) x += ONE_N;
  return x * x === n ? x : null;
}

/**
 * Readable text for a fraction: "−3/4", "12". Long numbers are shortened to
 * their first and last digits with the digit count, e.g. "1234…5678 (52 digits)",
 * once they pass `maxDigits` digits.
 */
export function formatQ(a: Q, maxDigits = 24): string {
  const part = (n: bigint) => {
    const s = abs(n).toString();
    if (s.length <= maxDigits) return s;
    return `${s.slice(0, 6)}…${s.slice(-6)} (${s.length} digits)`;
  };
  const sgn = a.num < ZERO_N ? '−' : '';
  if (a.den === ONE_N) return sgn + part(a.num);
  return `${sgn}${part(a.num)}/${part(a.den)}`;
}

