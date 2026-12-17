/**
 * The cycle equation of the shortcut map T(n) = n/2 or (3n + 1)/2.
 *
 * Fix a pattern of parities v₀ … v_{N−1} with K ones. Running T along that pattern sends n to
 *
 *   Tᴺ(n) = (3ᴷ·n + S)/2ᴺ,   S = Σ over the odd steps j of 3^(odd steps after j)·2ʲ,
 *
 * so the pattern repeats for ever exactly when n = (3ᴷn + S)/2ᴺ, that is n·(2ᴺ − 3ᴷ) = S. Every
 * pattern therefore has exactly one solution, n = S/(2ᴺ − 3ᴷ): a rational number with an odd
 * denominator. It is a positive integer only for the patterns of 1 → 2 → 1; it is a negative integer
 * for the cycles through −1, −5 and −17; for every other pattern known it is a fraction. S > 0, so a
 * positive cycle needs 2ᴺ > 3ᴷ, and since S is small compared with 3ᴷ·n, 2ᴺ only slightly larger.
 *
 * Rationals with odd denominator q are iterated by acting on the numerator: if x = p/q then
 * T(x) = T_q(p)/q with T_q(p) = p/2 for even p and (3p + q)/2 for odd p (Lagarias 1990).
 */

import { ONE, THREE, TWO, ZERO } from './core';
import { parseInteger } from './input';

export interface PatternCycle {
  /** Number of steps N and odd steps K in the pattern. */
  steps: number;
  odd: number;
  /** S in n·(2ᴺ − 3ᴷ) = S. */
  S: bigint;
  /** 2ᴺ − 3ᴷ (odd; negative when 3ᴷ > 2ᴺ). */
  gap: bigint;
  /** n = num/den in lowest terms, den > 0 and odd. */
  num: bigint;
  den: bigint;
  /** The whole orbit of n under the pattern, as numerators over den: n, T(n), …, T^{N−1}(n). */
  orbit: bigint[];
}

const abs = (x: bigint) => (x < ZERO ? -x : x);

export function gcd(a: bigint, b: bigint): bigint {
  let x = abs(a);
  let y = abs(b);
  while (y !== ZERO) [x, y] = [y, x % y];
  return x;
}

/** One step of T on the rational p/q (q odd and positive), returned as a numerator over the same q. */
export function stepOverDenominator(p: bigint, q: bigint): bigint {
  return (p & ONE) === ZERO ? p >> ONE : (THREE * p + q) >> ONE;
}

/** The unique rational whose T-orbit repeats the given parity pattern for ever (bits: 1 = odd). */
export function cycleFromPattern(bits: readonly number[]): PatternCycle {
  if (bits.length === 0) throw new RangeError('the pattern needs at least one step');
  let A = ONE; // 3^(odd so far)
  let S = ZERO;
  let pow = ONE; // 2^j
  let K = 0;
  for (const v of bits) {
    if (v) {
      A *= THREE;
      S = THREE * S + pow;
      K++;
    }
    pow *= TWO;
  }
  const gap = pow - A;
  let num = S;
  let den = gap;
  if (den < ZERO) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  if (g > ONE) {
    num /= g;
    den /= g;
  }
  const orbit: bigint[] = [num];
  let x = num;
  for (let j = 1; j < bits.length; j++) {
    x = stepOverDenominator(x, den);
    orbit.push(x);
  }
  return { steps: bits.length, odd: K, S, gap, num, den, orbit };
}

/** The parities of the first `steps` values of the T-orbit of p/q (q odd): the pattern it follows. */
export function patternOf(p: bigint, q: bigint, steps: number): number[] {
  const out: number[] = [];
  let x = p;
  for (let j = 0; j < steps; j++) {
    out.push(Number(x & ONE));
    x = stepOverDenominator(x, q);
  }
  return out;
}

/** The pattern repeated by a cycle given as integer values (so it can be fed back to cycleFromPattern). */
export function patternOfCycle(values: readonly bigint[]): number[] {
  return values.map((v) => Number(v & ONE));
}

/** True if the pattern is a repetition of a shorter one (then its cycle is that shorter cycle). */
export function isRepetition(bits: readonly number[]): boolean {
  const n = bits.length;
  for (let p = 1; p < n; p++) {
    if (n % p !== 0) continue;
    let ok = true;
    for (let i = p; i < n && ok; i++) ok = bits[i] === bits[i - p];
    if (ok) return true;
  }
  return false;
}

export type RationalResult = { ok: true; p: bigint; q: bigint } | { ok: false; error: string };

/** Parse "p" or "p/q" with q odd and positive, into lowest terms. */
export function parseRational(text: string, maxDigits = 60): RationalResult {
  const parts = text.replace(/\s/g, '').split('/');
  if (parts.length > 2) return { ok: false, error: 'type a whole number or a fraction such as −5/7' };
  const p = parseInteger(parts[0], { maxDigits });
  if (!p.ok) return { ok: false, error: p.error };
  if (parts.length === 1) return { ok: true, p: p.value, q: ONE };
  const q = parseInteger(parts[1], { min: 1, maxDigits: 30 });
  if (!q.ok) return { ok: false, error: `denominator: ${q.error}` };
  if ((q.value & ONE) === ZERO) return { ok: false, error: 'the denominator must be odd, or the map is not defined' };
  const g = gcd(p.value, q.value);
  return { ok: true, p: p.value / g, q: q.value / g };
}
