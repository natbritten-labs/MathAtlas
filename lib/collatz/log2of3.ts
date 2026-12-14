/**
 * log₂ 3 to any precision, its continued fraction, and what they say about Collatz cycles.
 *
 * A cycle of the shortcut map T(n) = n/2 or (3n + 1)/2 with K odd steps and N steps in all returns
 * to its start, so multiplying the ratios T(x)/x round the cycle gives 1:
 *
 *   2ᴺ = ∏ over the odd x in the cycle of (3 + 1/x),   so   3ᴷ < 2ᴺ < (3 + 1/x_min)ᴷ.
 *
 * Taking logarithms, log₂ 3 < N/K < log₂ 3 + log₂(1 + 1/(3·x_min)). If every start up to X₀ is known
 * to reach 1, then x_min > X₀, so N/K lies in a window above log₂ 3 of width about 1/(3·X₀·ln 2), and
 * K is at least the smallest denominator of any fraction in that window. This is the argument of
 * Crandall (1978) and Eliahou (1993); Hercher (2023) sharpens the window.
 *
 * Everything is exact: ln 2 and ln 3 come from the series atanh(1/m) = Σ 1/((2k+1)m²ᵏ⁺¹), summed in
 * BigInt fixed point with an explicit error bound, so log₂ 3 is known to lie in an interval [lo, hi]
 * whose width shrinks with the precision. Continued-fraction terms and digits are reported only where
 * both ends of the interval agree, so nothing printed depends on rounding.
 *
 * The project targets ES2017, so BigInt literals are not available.
 */

import { ONE, ZERO, logBig } from './core';

const TWO = BigInt(2);
const TEN = BigInt(10);

/** A non-negative rational p/q with q > 0 (not necessarily in lowest terms). */
export interface Rational {
  p: bigint;
  q: bigint;
}

/** atanh(1/m)·2ᴮ rounded down term by term, and a bound on the total error in units of 2⁻ᴮ. */
function atanhInverse(m: bigint, bits: number): { value: bigint; error: bigint } {
  const scale = ONE << BigInt(bits);
  const m2 = m * m;
  let power = m; // m^(2k+1)
  let sum = ZERO;
  let terms = 0;
  for (let k = 0; ; k++) {
    const term = scale / power / BigInt(2 * k + 1);
    if (term === ZERO) break;
    sum += term;
    terms++;
    power *= m2;
  }
  // Each term is short by less than 2 units, and the tail after the last term is below 1 unit.
  return { value: sum, error: BigInt(2 * terms + 2) };
}

export interface Log2Of3 {
  /** Precision in bits: the bounds are lo/2^bits and hi/2^bits. */
  bits: number;
  lo: bigint;
  hi: bigint;
  /** ln 2 · 2^bits, rounded down, with its error bound. */
  ln2: bigint;
  ln2Error: bigint;
}

const cache = new Map<number, Log2Of3>();

/**
 * Bounds lo ≤ 2^bits · log₂ 3 ≤ hi. With `bits` = 3000 the interval has width about 2⁻²⁹⁹⁰, enough for
 * roughly 900 decimal digits. Results are cached by precision.
 */
export function log2Of3(bits = 1200): Log2Of3 {
  const b = Math.max(64, Math.min(20_000, Math.floor(bits)));
  const hit = cache.get(b);
  if (hit) return hit;
  const guard = 16;
  const work = b + guard;
  const a3 = atanhInverse(BigInt(3), work);
  const a5 = atanhInverse(BigInt(5), work);
  // ln 2 = 2 atanh(1/3); ln 3 = ln 2 + ln(3/2) = 2 atanh(1/3) + 2 atanh(1/5).
  const ln2 = TWO * a3.value;
  const e2 = TWO * a3.error;
  const ln3 = ln2 + TWO * a5.value;
  const e3 = e2 + TWO * a5.error;
  const scale = ONE << BigInt(b);
  const lo = ((ln3 - e3) * scale) / (ln2 + e2);
  const hi = ((ln3 + e3) * scale) / (ln2 - e2) + ONE;
  const shift = BigInt(guard);
  const result: Log2Of3 = { bits: b, lo, hi, ln2: ln2 >> shift, ln2Error: (e2 >> shift) + ONE };
  cache.set(b, result);
  return result;
}

/** The decimal digits of log₂ 3 that are certain at this precision, as "1.58496…" (no ellipsis). */
export function log2Of3Digits(digits: number): string {
  const d = Math.max(1, Math.min(5000, Math.floor(digits)));
  const { lo, hi, bits } = log2Of3(Math.ceil(d * 3.33) + 40);
  const p = TEN ** BigInt(d);
  const a = ((lo * p) >> BigInt(bits)).toString();
  const b = ((hi * p) >> BigInt(bits)).toString();
  let k = 0;
  while (k < a.length && a[k] === b[k]) k++;
  const sure = a.slice(0, Math.max(1, Math.min(k, d + 1)));
  return sure.length > 1 ? `${sure[0]}.${sure.slice(1)}` : sure;
}

/**
 * The continued-fraction terms shared by every number in [lo/q, hi/q]: the terms of any number in the
 * interval, as far as they are determined.
 */
export function continuedFractionOfInterval(lo: Rational, hi: Rational, maxTerms = 10_000): bigint[] {
  let a = { ...lo };
  let b = { ...hi };
  const out: bigint[] = [];
  while (out.length < maxTerms && a.q > ZERO && b.q > ZERO) {
    const fa = a.p / a.q;
    const fb = b.p / b.q;
    if (fa !== fb) break;
    out.push(fa);
    const ra = a.p - fa * a.q;
    const rb = b.p - fb * b.q;
    if (ra === ZERO || rb === ZERO) break;
    // Reciprocals swap the order of the ends.
    const na = { p: b.q, q: rb };
    const nb = { p: a.q, q: ra };
    a = na;
    b = nb;
  }
  return out;
}

/** The first `terms` partial quotients of log₂ 3, computed with enough precision to be certain. */
export function log2Of3ContinuedFraction(terms: number): bigint[] {
  const t = Math.max(1, Math.min(3000, Math.floor(terms)));
  // About 1.03 decimal digits (3.4 bits) per term on average (Lochs); allow a wide margin.
  let bits = Math.max(256, Math.ceil(t * 5) + 64);
  for (;;) {
    const { lo, hi } = log2Of3(bits);
    const scale = ONE << BigInt(bits);
    const cf = continuedFractionOfInterval({ p: lo, q: scale }, { p: hi, q: scale }, t + 1);
    if (cf.length > t || bits >= 20_000) return cf.slice(0, t);
    bits *= 2;
  }
}

export interface Convergent {
  /** Index k: the convergent [a₀; a₁, …, a_k]. */
  k: number;
  p: bigint;
  q: bigint;
  /** The partial quotient a_k. */
  a: bigint;
}

/** Convergents p_k/q_k of a continued fraction [a₀; a₁, a₂, …]. */
export function convergents(cf: readonly bigint[]): Convergent[] {
  let [p0, q0, p1, q1] = [ONE, ZERO, cf[0] ?? ZERO, ONE];
  const out: Convergent[] = cf.length ? [{ k: 0, p: p1, q: q1, a: cf[0] }] : [];
  for (let k = 1; k < cf.length; k++) {
    const p = cf[k] * p1 + p0;
    const q = cf[k] * q1 + q0;
    out.push({ k, p, q, a: cf[k] });
    [p0, q0, p1, q1] = [p1, q1, p, q];
  }
  return out;
}

const less = (a: Rational, b: Rational) => a.p * b.q < b.p * a.q;

/**
 * The fraction with the smallest denominator strictly between lo and hi (0 ≤ lo < hi; hi may be
 * null for +∞). It also has the smallest numerator, and is unique: the simplest fraction of the
 * Stern–Brocot tree in the interval.
 */
export function simplestBetween(lo: Rational, hi: Rational | null): Rational {
  // Iterative form of: n = ⌊lo⌋ + 1; if n < hi return n; else lo, hi share the integer part f, so
  // return f + 1/simplest(1/(hi − f), 1/(lo − f)).
  const stack: bigint[] = [];
  let a = lo;
  let b = hi;
  for (let guard = 0; guard < 100_000; guard++) {
    const f = a.p / a.q;
    const n = f + ONE;
    if (b === null || less({ p: n, q: ONE }, b)) {
      // Unwind: x = f_k + 1/x_{k+1}.
      let p = n;
      let q = ONE;
      while (stack.length) {
        const fk = stack.pop() as bigint;
        [p, q] = [fk * p + q, p];
      }
      return { p, q };
    }
    stack.push(f);
    const loRem = a.p - f * a.q; // lo − f, over a.q
    const hiRem = b.p - f * b.q; // hi − f, over b.q (positive, since hi > lo ≥ f)
    const nextLo = { p: b.q, q: hiRem };
    const nextHi = loRem === ZERO ? null : { p: a.q, q: loRem };
    a = nextLo;
    b = nextHi;
  }
  throw new Error('simplestBetween did not converge');
}

export interface CycleBound {
  /** Fewest odd steps (K) a non-trivial positive cycle can have. */
  oddSteps: bigint;
  /** Fewest steps of T (N), which is also the number of halvings in a 3n + 1 cycle. */
  tSteps: bigint;
  /** Fewest steps of the 3n + 1 map: N + K. */
  collatzSteps: bigint;
  /** Width of the window above log₂ 3 that N/K must lie in (a float, for display). */
  window: number;
}

/**
 * The lower bound on the size of a non-trivial cycle given that every start up to X₀ reaches 1,
 * from the window log₂ 3 < N/K < log₂ 3 + log₂(1 + 1/(3X₀)) ≤ log₂ 3 + 1/(3X₀ ln 2). Every bound here
 * is rounded outward, so the answer is a valid lower bound. Pass `window` (a positive rational) to
 * use a different width, such as one from a sharper estimate.
 */
export function cycleBoundFromVerification(X0: bigint, window?: Rational, bits = 1200): CycleBound {
  if (X0 < ONE) throw new RangeError('X0 must be at least 1');
  const L = log2Of3(bits);
  const scale = ONE << BigInt(L.bits);
  // 1/(3 X₀ ln 2) ≤ 2^bits / (3 X₀ (ln2·2^bits − error)): an upper bound for the width.
  const w: Rational = window ?? { p: scale, q: BigInt(3) * X0 * (L.ln2 - L.ln2Error) };
  const lo: Rational = { p: L.lo, q: scale };
  const hi: Rational = { p: L.hi * w.q + w.p * scale, q: scale * w.q };
  const f = simplestBetween(lo, hi);
  return { oddSteps: f.q, tSteps: f.p, collatzSteps: f.p + f.q, window: Math.exp(logBig(w.p) - logBig(w.q)) };
}

/** a·log 2 − b·log 3 in natural logs, for display: positive exactly when 2ᵃ > 3ᵇ. */
export function powerGap(a: number, b: number): number {
  return a * Math.LN2 - b * Math.log(3);
}
