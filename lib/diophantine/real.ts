/**
 * Real numbers to many digits, with a guaranteed error, for the Diophantine Approximation module.
 *
 * A double holds about 16 significant digits, and every demo in this module eventually needs more:
 * a continued fraction of π to 200 terms, or the distance from q·∛2 to the nearest integer when q has
 * 80 digits. So constants are computed in fixed-point BigInt arithmetic: a value is an Interval
 * [lo, hi] / scale that certainly contains the number. Series are summed with guard digits and their
 * truncation error bounded explicitly; roots of integer polynomials are certified by a sign change.
 */
import { abs, ln } from '@/lib/abc/bigint';

export const ZERO = BigInt(0);
export const ONE = BigInt(1);
export const TWO = BigInt(2);
export const TEN = BigInt(10);

/** The real number lies in [lo / scale, hi / scale]. */
export interface Interval {
  lo: bigint;
  hi: bigint;
  scale: bigint;
}

export function pow10(k: number): bigint {
  return TEN ** BigInt(Math.max(0, Math.floor(k)));
}

/** Clamp a requested precision to something the browser can afford. */
export function clampDigits(digits: number): number {
  if (!Number.isFinite(digits)) return 60;
  return Math.max(20, Math.min(2000, Math.floor(digits)));
}

/** Floor division for BigInt (rounds towards −∞). */
export function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  return (a % b !== ZERO) && ((a < ZERO) !== (b < ZERO)) ? q - ONE : q;
}

/** The midpoint of an interval as a double. */
export function toNumber(x: Interval): number {
  return ratioToNumber(x.lo + x.hi, TWO * x.scale);
}

/** a / b as a double, accurate even when a and b have hundreds of digits. */
export function ratioToNumber(a: bigint, b: bigint): number {
  if (b === ZERO) return Number.NaN;
  if (a === ZERO) return 0;
  const sign = (a < ZERO) !== (b < ZERO) ? -1 : 1;
  const r = Math.exp(ln(abs(a)) - ln(abs(b)));
  return sign * r;
}

/** log₁₀(a / b) for positive a, b, accurate to double precision whatever their size. */
export function log10Ratio(a: bigint, b: bigint): number {
  return (ln(abs(a)) - ln(abs(b))) / Math.LN10;
}

/** Arctan(1/x) · scale for an integer x ≥ 2, with error below 2 units (alternating series). */
function atanInv(x: bigint, scale: bigint): bigint {
  const x2 = x * x;
  let term = scale / x;
  let sum = term;
  let k = ONE;
  let sign = -1;
  while (term !== ZERO) {
    term /= x2;
    k += TWO;
    const t = term / k;
    sum += sign < 0 ? -t : t;
    sign = -sign;
  }
  return sum;
}

/** Atanh(1/x) · scale for an integer x ≥ 2 (all terms positive; error below 2 units per term count). */
function atanhInv(x: bigint, scale: bigint): bigint {
  const x2 = x * x;
  let term = scale / x;
  let sum = term;
  let k = ONE;
  while (term !== ZERO) {
    term /= x2;
    k += TWO;
    sum += term / k;
  }
  return sum;
}

/**
 * Wraps a value computed with `guard` extra digits into a certified interval at the requested scale.
 * Every series below accumulates at most a few thousand units of rounding error at the guarded
 * scale, far below 10^guard, so after flooring one unit of slack on each side is enough.
 */
function settle(valueWithGuard: bigint, guard: number, scale: bigint): Interval {
  const v = floorDiv(valueWithGuard, pow10(guard));
  return { lo: v - ONE, hi: v + TWO, scale };
}

const GUARD = 12;

/** π by Machin’s formula π = 16 atan(1/5) − 4 atan(1/239). */
export function computePi(digits: number): Interval {
  const d = clampDigits(digits);
  const s = pow10(d + GUARD);
  const v = BigInt(16) * atanInv(BigInt(5), s) - BigInt(4) * atanInv(BigInt(239), s);
  return settle(v, GUARD, pow10(d));
}

/** e = Σ 1/k!. */
export function computeE(digits: number): Interval {
  const d = clampDigits(digits);
  const s = pow10(d + GUARD);
  let term = s;
  let sum = s;
  let k = ONE;
  while (term !== ZERO) {
    term /= k;
    sum += term;
    k += ONE;
  }
  return settle(sum, GUARD, pow10(d));
}

/** log 2 = 2 atanh(1/3). */
export function computeLog2(digits: number): Interval {
  const d = clampDigits(digits);
  const s = pow10(d + GUARD);
  return settle(TWO * atanhInv(BigInt(3), s), GUARD, pow10(d));
}

/** log 3 = log 2 + log(3/2) = 2 atanh(1/3) + 2 atanh(1/5). */
export function computeLog3(digits: number): Interval {
  const d = clampDigits(digits);
  const s = pow10(d + GUARD);
  return settle(TWO * atanhInv(BigInt(3), s) + TWO * atanhInv(BigInt(5), s), GUARD, pow10(d));
}

/**
 * ζ(3) by the series Apéry used: ζ(3) = (5/2) Σ_{n ≥ 1} (−1)^(n+1) / (n³ · C(2n, n)).
 * The terms shrink by a factor of about 4 each step.
 */
export function computeZeta3(digits: number): Interval {
  const d = clampDigits(digits);
  const s = pow10(d + GUARD);
  let sum = ZERO;
  let binom = TWO; // C(2, 1)
  for (let n = 1; ; n++) {
    const N = BigInt(n);
    if (n > 1) binom = (binom * BigInt(2 * n) * BigInt(2 * n - 1)) / (N * N);
    const t = s / (N * N * N * binom);
    if (t === ZERO) break;
    sum += n % 2 === 1 ? t : -t;
  }
  return settle((BigInt(5) * sum) / TWO, GUARD, pow10(d));
}

/**
 * ⌊n^(1/k)⌋ exactly, for n ≥ 0 of any size: Newton’s method from a power of two above the root,
 * which decreases monotonically to the answer.
 */
export function iroot(n: bigint, k: number): bigint {
  if (n < ZERO) throw new RangeError('iroot of a negative number');
  if (n < TWO || k === 1) return n;
  const K = BigInt(k);
  const bits = n.toString(2).length;
  let x = ONE << BigInt(Math.ceil(bits / k));
  for (;;) {
    const y = ((K - ONE) * x + n / x ** (K - ONE)) / K;
    if (y >= x) break;
    x = y;
  }
  while (x ** K > n) x -= ONE;
  return x;
}

/** The real k-th root of a positive integer n, certified: ⌊n^(1/k)·10^d⌋ exactly. */
export function computeRoot(n: number, k: number, digits: number): Interval {
  const d = clampDigits(digits);
  const scale = pow10(d);
  const r = iroot(BigInt(n) * scale ** BigInt(k), k);
  return { lo: r, hi: r + ONE, scale };
}

/** The golden ratio (1 + √5)/2. */
export function computePhi(digits: number): Interval {
  const d = clampDigits(digits);
  const scale = pow10(d);
  const r = iroot(BigInt(5) * scale * scale, 2); // ⌊√5·10^d⌋
  return { lo: (scale + r) / TWO, hi: (scale + r + ONE) / TWO + ONE, scale };
}

/** Exact sign of the integer polynomial c₀ + c₁x + … at x = v / scale. */
export function signAt(coeffs: readonly number[], v: bigint, scale: bigint): number {
  const deg = coeffs.length - 1;
  let total = ZERO;
  let vp = ONE;
  for (let i = 0; i <= deg; i++) {
    total += BigInt(coeffs[i]) * vp * scale ** BigInt(deg - i);
    vp *= v;
  }
  return total > ZERO ? 1 : total < ZERO ? -1 : 0;
}

/**
 * A real root of the integer polynomial with coefficients [c₀, c₁, …] (constant first) in the
 * bracket [a, b] (doubles with a sign change), to `digits` decimals. Bisection on exact signs, so
 * the result is certified: the polynomial changes sign between lo and hi.
 */
export function computePolyRoot(coeffs: readonly number[], a: number, b: number, digits: number): Interval {
  const d = clampDigits(digits);
  const scale = pow10(d);
  let lo = BigInt(Math.floor(a * 1e6)) * pow10(d - 6);
  let hi = BigInt(Math.ceil(b * 1e6)) * pow10(d - 6);
  const sLo = signAt(coeffs, lo, scale);
  const sHi = signAt(coeffs, hi, scale);
  if (sLo === 0) return { lo, hi: lo, scale };
  if (sHi === 0) return { lo: hi, hi, scale };
  if (sLo === sHi) throw new RangeError('no sign change in the bracket');
  while (hi - lo > ONE) {
    const mid = (lo + hi) / TWO;
    const s = signAt(coeffs, mid, scale);
    if (s === 0) return { lo: mid, hi: mid, scale };
    if (s === sLo) lo = mid;
    else hi = mid;
  }
  return { lo, hi, scale };
}

/**
 * The fractional distance from q·α to the nearest integer, ‖qα‖, as a double, with the nearest
 * integer p. Exact enough as long as q is far below the interval’s scale.
 */
export function distanceToInteger(alpha: Interval, q: bigint): { p: bigint; dist: number; signed: number } {
  const mid = alpha.lo + alpha.hi; // 2·scale·α approximately
  const twoS = TWO * alpha.scale;
  const qa = q * mid; // q·α·2S
  const p = floorDiv(qa + alpha.scale, twoS); // round(qα)
  const diff = qa - p * twoS;
  const signed = ratioToNumber(diff, twoS);
  return { p, dist: Math.abs(signed), signed };
}

/** |α − p/q| as log₁₀, or −Infinity when it vanishes at this precision. */
export function log10Error(alpha: Interval, p: bigint, q: bigint): number {
  const mid = alpha.lo + alpha.hi;
  const diff = abs(q * mid - TWO * p * alpha.scale);
  if (diff === ZERO) return -Infinity;
  return log10Ratio(diff, TWO * alpha.scale * q);
}

/** The interval’s width in decimal digits: how many digits of the number are trustworthy. */
export function precisionDigits(x: Interval): number {
  const w = x.hi - x.lo;
  if (w <= ZERO) return x.scale.toString().length - 1;
  return Math.max(0, Math.floor(log10Ratio(x.scale, w)));
}

/** The first n decimals of x (taken from the lower end), as a string like "3.14159…". */
export function decimalString(x: Interval, n: number): string {
  const s = x.scale.toString().length - 1;
  const k = Math.min(n, s);
  const v = floorDiv(x.lo, pow10(s - k));
  const neg = v < ZERO;
  const body = abs(v).toString().padStart(k + 1, '0');
  const ip = body.slice(0, body.length - k);
  const fp = body.slice(body.length - k);
  return `${neg ? '−' : ''}${ip}.${fp}`;
}
