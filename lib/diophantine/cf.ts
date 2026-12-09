/**
 * Continued fractions in exact BigInt arithmetic.
 *
 * α = a₀ + 1/(a₁ + 1/(a₂ + …)), written [a₀; a₁, a₂, …]. The convergents pₙ/qₙ obey
 * pₙ = aₙpₙ₋₁ + pₙ₋₂ and qₙ = aₙqₙ₋₁ + qₙ₋₂, and the semiconvergents (pₙ₋₂ + k·pₙ₋₁)/(qₙ₋₂ + k·qₙ₋₁),
 * 0 < k < aₙ, fill in between. For a number known only to lie in an interval, a partial quotient is
 * reported only when both ends of the interval agree on it, so every term printed is certain.
 */
import { floorDiv, ONE, ZERO, type Interval } from './real';

export interface Fraction {
  p: bigint;
  q: bigint;
}

/** The continued fraction of the rational p/q (q > 0), by Euclid’s algorithm. */
export function cfOfRational(p: bigint, q: bigint, maxTerms = 10_000): bigint[] {
  if (q <= ZERO) throw new RangeError('denominator must be positive');
  const out: bigint[] = [];
  let a = p;
  let b = q;
  while (b !== ZERO && out.length < maxTerms) {
    const t = floorDiv(a, b);
    out.push(t);
    [a, b] = [b, a - t * b];
  }
  return out;
}

/**
 * The partial quotients that every number in the interval shares. The set of reals that begin
 * with a given list of partial quotients is an interval, so if both endpoints agree on a term,
 * so does everything between them.
 */
export function cfOfInterval(x: Interval, maxTerms = 10_000): bigint[] {
  const out: bigint[] = [];
  let a1 = x.lo;
  let b1 = x.scale;
  let a2 = x.hi;
  let b2 = x.scale;
  while (b1 !== ZERO && b2 !== ZERO && out.length < maxTerms) {
    const t1 = floorDiv(a1, b1);
    const t2 = floorDiv(a2, b2);
    if (t1 !== t2) break;
    out.push(t1);
    [a1, b1] = [b1, a1 - t1 * b1];
    [a2, b2] = [b2, a2 - t2 * b2];
  }
  return out;
}

/** Convergents p₀/q₀, p₁/q₁, … of [a₀; a₁, …]. */
export function convergents(terms: readonly bigint[]): Fraction[] {
  const out: Fraction[] = [];
  let pPrev = ONE;
  let qPrev = ZERO;
  let p = terms.length ? terms[0] : ZERO;
  let q = ONE;
  if (!terms.length) return out;
  out.push({ p, q });
  for (let i = 1; i < terms.length; i++) {
    const a = terms[i];
    [pPrev, p] = [p, a * p + pPrev];
    [qPrev, q] = [q, a * q + qPrev];
    out.push({ p, q });
  }
  return out;
}

export interface Approximant extends Fraction {
  /** 'convergent' for pₙ/qₙ, 'semi' for a semiconvergent. */
  kind: 'convergent' | 'semi';
  /** n, the index of the convergent (or of the convergent the semiconvergent leads to). */
  index: number;
  /** For a semiconvergent, the k in (pₙ₋₂ + k·pₙ₋₁)/(qₙ₋₂ + k·qₙ₋₁). */
  k?: number;
}

/**
 * Every convergent and semiconvergent with denominator at most qMax, in order of denominator.
 * Semiconvergents with large k are listed only up to `maxSemiPerTerm` per partial quotient.
 */
export function approximants(terms: readonly bigint[], qMax: bigint, maxSemiPerTerm = 400): Approximant[] {
  const conv = convergents(terms);
  const out: Approximant[] = [];
  // p₋₁/q₋₁ = 1/0 starts the recurrence, so semiconvergents begin between it and p₀/q₀.
  const at = (i: number): Fraction => (i < 0 ? { p: ONE, q: ZERO } : conv[i]);
  for (let n = 0; n < conv.length; n++) {
    if (n >= 1) {
      const a = terms[n];
      const kMax = a - ONE;
      const limit = kMax < BigInt(maxSemiPerTerm) ? Number(kMax) : maxSemiPerTerm;
      for (let k = 1; k <= limit; k++) {
        const K = BigInt(k);
        const q = at(n - 2).q + K * conv[n - 1].q;
        if (q > qMax) break;
        out.push({ p: at(n - 2).p + K * conv[n - 1].p, q, kind: 'semi', index: n, k });
      }
    }
    if (conv[n].q > qMax) break;
    out.push({ ...conv[n], kind: 'convergent', index: n });
  }
  return out;
}

/** The exact value of a finite continued fraction, as a reduced fraction. */
export function cfValue(terms: readonly bigint[]): Fraction {
  const c = convergents(terms);
  return c.length ? c[c.length - 1] : { p: ZERO, q: ONE };
}

/**
 * The periodic continued fraction of √n for a non-square n: √n = [a₀; period, period, …]. Exact
 * integer recurrence (mₖ, dₖ, aₖ); the period ends with 2a₀.
 */
export function sqrtPeriod(n: number): { a0: number; period: number[] } {
  const a0 = Math.floor(Math.sqrt(n));
  if (a0 * a0 === n) return { a0, period: [] };
  const period: number[] = [];
  let m = 0;
  let d = 1;
  let a = a0;
  for (let guard = 0; guard < 100_000; guard++) {
    m = d * a - m;
    d = (n - m * m) / d;
    a = Math.floor((a0 + m) / d);
    period.push(a);
    if (a === 2 * a0) break;
  }
  return { a0, period };
}

/** First `count` terms of [a₀; period repeated]. */
export function expandPeriodic(a0: number, period: readonly number[], count: number): bigint[] {
  const out = [BigInt(a0)];
  if (!period.length) return out;
  for (let i = 0; out.length < count; i++) out.push(BigInt(period[i % period.length]));
  return out;
}

/** [a₀; a₁, …] as a double, evaluated from the tail. */
export function cfToNumber(terms: readonly number[]): number {
  let x = 0;
  for (let i = terms.length - 1; i >= 1; i--) x = 1 / (terms[i] + x);
  return (terms[0] ?? 0) + x;
}
