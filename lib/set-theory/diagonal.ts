/**
 * Uncountable sets: Cantor's diagonal argument on a finite window, Cantor's theorem for finite sets,
 * explicit bijections between intervals and the line, binary sequences as subsets of ℕ and as points
 * of [0, 1], and the count of finite descriptions.
 *
 * A list of infinite sequences is held as rows of digits; only a finite window of each row is ever
 * stored, and the diagonal move only ever looks at digit n of row n, so a window of R rows needs R
 * digits of each row.
 */
import { gcd } from './countable';
import { has, type Mask } from './finite';

export type DigitMode = 'binary' | 'decimal';

// ---------------------------------------------------------------- the diagonal

/**
 * The digit the diagonal writes in place of d.
 *
 * Binary: 0 ↔ 1. Decimal: 5 unless d is already 5, then 4. Using only the digits 4 and 5 matters:
 * some numbers have two decimal expansions (0.4999… = 0.5000…), so a new expansion that differs from
 * row n in one digit could still name the same number as row n. An expansion made only of 4s and 5s
 * never ends in an endless run of 0s or 9s, so it is the only expansion of its number; it differs from
 * every row's expansion, hence from every row's number.
 */
export function flipDigit(d: number, mode: DigitMode): number {
  if (mode === 'binary') return d === 0 ? 1 : 0;
  return d === 5 ? 4 : 5;
}

/**
 * The antidiagonal of the first `count` rows (default: all of them): digit n is the flip of digit n
 * of row n. Returns null if some row is too short to have a digit n.
 */
export function antidiagonal(rows: readonly (readonly number[])[], mode: DigitMode, count = rows.length): number[] | null {
  const out: number[] = [];
  for (let n = 0; n < Math.min(count, rows.length); n++) {
    if (rows[n].length <= n) return null;
    out.push(flipDigit(rows[n][n], mode));
  }
  return out;
}

/**
 * The proof checker: for each row n in the window, the first position where the new sequence differs
 * from row n, which is at most n (the diagonal guarantees position n works). Returns null for a row
 * the new sequence does not differ from inside the window, which the diagonal never allows.
 */
export function differences(rows: readonly (readonly number[])[], fresh: readonly number[]): (number | null)[] {
  return rows.slice(0, fresh.length).map((row) => {
    for (let i = 0; i < fresh.length && i < row.length; i++) if (row[i] !== fresh[i]) return i;
    return null;
  });
}

/**
 * The first `length` digits after the point of p/q in the given base (0 ≤ p ≤ q, q ≥ 1), by long
 * division. For a fraction with two expansions this is the one ending in 0s. p = q gives all
 * (base − 1)s, the expansion 0.111… or 0.999… of 1.
 */
export function expansion(p: number, q: number, base: number, length: number): number[] | null {
  if (!Number.isInteger(p) || !Number.isInteger(q) || q < 1 || p < 0 || p > q) return null;
  if (p === q) return new Array(length).fill(base - 1);
  const out: number[] = [];
  let r = p;
  for (let i = 0; i < length; i++) {
    r *= base;
    out.push(Math.floor(r / q));
    r %= q;
  }
  return out;
}

// ---------------------------------------------------------------- Cantor's theorem, finite form

/** D = {x ∈ A : x ∉ f(x)} for f from {0, …, n − 1} to its subsets (f[x] a bitmask). */
export function diagonalSet(f: readonly Mask[]): Mask {
  let d = 0;
  f.forEach((fx, x) => {
    if (!has(fx, x)) d |= 1 << x;
  });
  return d;
}

/**
 * Why each f(x) is not D: they disagree about x itself. Returns, for each x, whether x ∈ f(x) and
 * whether x ∈ D (always opposite).
 */
export function cantorWitnesses(f: readonly Mask[]): { x: number; inImage: boolean; inD: boolean }[] {
  const d = diagonalSet(f);
  return f.map((fx, x) => ({ x, inImage: has(fx, x), inD: has(d, x) }));
}

/** Is the subset s one of the values f(x)? */
export function hitBy(f: readonly Mask[], s: Mask): boolean {
  return f.some((fx) => fx === s);
}

// ---------------------------------------------------------------- (0, 1) and the line

/** x ↦ tan(π(x − ½)), a bijection from (0, 1) onto ℝ; null outside (0, 1). */
export function tanMap(x: number): number | null {
  if (!(x > 0 && x < 1)) return null;
  return Math.tan(Math.PI * (x - 0.5));
}

/** The inverse of tanMap: y ↦ ½ + arctan(y)/π. */
export function tanInverse(y: number): number | null {
  if (!Number.isFinite(y)) return null;
  return 0.5 + Math.atan(y) / Math.PI;
}

/**
 * A piecewise-linear bijection from (0, 1) onto ℝ with infinitely many pieces: the stretch
 * [1 − 2^−(k+1), 1 − 2^−(k+2)) goes linearly onto [k, k + 1) for k = 0, 1, 2, …, covering [½, 1) → [0, ∞),
 * and x < ½ goes to minus the image of 1 − x. (No map with finitely many linear pieces can do it:
 * its image would be bounded.) Returns null outside (0, 1).
 */
export function stairMap(x: number): number | null {
  if (!(x > 0 && x < 1)) return null;
  if (x < 0.5) {
    const y = stairMap(1 - x);
    return y === null ? null : -y;
  }
  const gap = 1 - x; // in (0, ½]
  let k = Math.floor(-Math.log2(gap)) - 1;
  // Correct for rounding in log2 at the piece boundaries.
  while (k > 0 && gap > Math.pow(2, -(k + 1))) k--;
  while (gap <= Math.pow(2, -(k + 2))) k++;
  const start = 1 - Math.pow(2, -(k + 1));
  return k + (x - start) / Math.pow(2, -(k + 2));
}

/** The inverse of stairMap. Returns null for non-finite y, or when the answer rounds to 0 or 1. */
export function stairInverse(y: number): number | null {
  if (!Number.isFinite(y)) return null;
  if (y < 0) {
    const x = stairInverse(-y);
    return x === null ? null : 1 - x;
  }
  const k = Math.floor(y);
  const x = 1 - Math.pow(2, -(k + 1)) + (y - k) * Math.pow(2, -(k + 2));
  return x > 0 && x < 1 ? x : null;
}

// ---------------------------------------------------------------- [0, 1) and (0, 1), Hilbert's hotel

/** A rational p/q in lowest terms with q ≥ 1. */
export type Rational = readonly [number, number];

function reduce(p: number, q: number): Rational {
  const g = gcd(p, q) || 1;
  return [p / g, q / g];
}

/**
 * The bijection [0, 1) → (0, 1): 0 ↦ ½, 1/n ↦ 1/(n + 1) for n ≥ 2, and every other point stays where
 * it is. The points 0, ½, ⅓, ¼, … are the guests of a hotel each moving one room along, which frees the
 * room 0 is leaving. Returns null for a point outside [0, 1).
 */
export function hotelShift([p0, q0]: Rational): Rational | null {
  if (!Number.isInteger(p0) || !Number.isInteger(q0) || q0 < 1 || p0 < 0 || p0 >= q0) return null;
  const [p, q] = reduce(p0, q0);
  if (p === 0) return [1, 2];
  if (p === 1) return [1, q + 1];
  return [p, q];
}

/** The inverse map (0, 1) → [0, 1). Returns null for a point outside (0, 1). */
export function hotelUnshift([p0, q0]: Rational): Rational | null {
  if (!Number.isInteger(p0) || !Number.isInteger(q0) || q0 < 1 || p0 <= 0 || p0 >= q0) return null;
  const [p, q] = reduce(p0, q0);
  if (p === 1 && q === 2) return [0, 1];
  if (p === 1) return [1, q - 1];
  return [p, q];
}

// ---------------------------------------------------------------- binary sequences, subsets, points

/**
 * An infinite binary sequence held as a finite window followed by an endless tail of one digit.
 * Digit i says whether i belongs to the subset of ℕ; the point of [0, 1] is 0.b₀b₁b₂… in binary.
 */
export interface TailedBits {
  bits: readonly number[];
  tail: 0 | 1;
}

/** The members of the subset of ℕ inside the window (with a tail of 1s, every n ≥ the window length belongs too). */
export function subsetMembers({ bits }: TailedBits): number[] {
  const out: number[] = [];
  bits.forEach((b, i) => {
    if (b) out.push(i);
  });
  return out;
}

/** The point 0.b₀b₁b₂… of [0, 1] as an exact fraction [numerator, 2^L] (L = window length ≤ 30). */
export function binaryPoint({ bits, tail }: TailedBits): Rational {
  const L = bits.length;
  if (L > 30) throw new RangeError('window longer than 30 digits');
  let p = 0;
  for (const b of bits) p = 2 * p + (b ? 1 : 0);
  // A tail of 1s adds 2^−L: 0.000…0111… = 0.000…1000….
  p += tail;
  return [p, Math.pow(2, L)];
}

/**
 * The other binary expansion of the same point, if there is one: 0.x0111… and 0.x1000… are equal.
 * Every point with two expansions is a fraction with a power of 2 below, so countably many.
 * Returns null when the sequence is the only expansion of its point (0.000… and 0.111… = 1 included).
 */
export function binaryTwin({ bits, tail }: TailedBits): TailedBits | null {
  const target = tail === 0 ? 1 : 0;
  const i = bits.lastIndexOf(target);
  if (i < 0) return null;
  const next = bits.slice();
  next[i] = 1 - target;
  for (let j = i + 1; j < next.length; j++) next[j] = target;
  return { bits: next, tail: target as 0 | 1 };
}

/** The nested halves 0.b₀…: after k digits the point lies in [a/2^k, (a + 1)/2^k]. Returns [lo, hi] for k = 0 … L. */
export function bisection(bits: readonly number[]): [number, number][] {
  const out: [number, number][] = [[0, 1]];
  let lo = 0;
  let width = 1;
  for (const b of bits) {
    width /= 2;
    if (b) lo += width;
    out.push([lo, lo + width]);
  }
  return out;
}

// ---------------------------------------------------------------- finite descriptions

/** The number of strings of length 0 to L over an alphabet of k symbols, exactly: 1 + k + k² + … + k^L. */
export function stringsUpTo(L: number, k: number): bigint {
  if (!Number.isInteger(L) || L < 0 || !Number.isInteger(k) || k < 0) throw new RangeError('L and k must be whole numbers');
  const K = BigInt(k);
  let total = BigInt(0);
  let power = BigInt(1);
  for (let i = 0; i <= L; i++) {
    total += power;
    power *= K;
  }
  return total;
}

/** The fractions p/q in (0, 1) in lowest terms, listed by denominator and then numerator: ½, ⅓, ⅔, ¼, ¾, …. */
export function unitFractions(count: number): Rational[] {
  const out: Rational[] = [];
  for (let q = 2; out.length < count; q++)
    for (let p = 1; p < q && out.length < count; p++) if (gcd(p, q) === 1) out.push([p, q]);
  return out;
}

/**
 * Cover the n-th listed point (n = 0, 1, 2, …) with an interval of length ε/2^(n+1) centred on it,
 * clipped to [0, 1], and return the total length of the union. It never exceeds ε, however many points
 * are covered: a list of points, however long, takes up no length at all.
 */
export function coverLength(points: readonly number[], epsilon: number): number {
  const intervals = points
    .map((x, n) => {
      const half = epsilon / Math.pow(2, n + 2);
      return [Math.max(0, x - half), Math.min(1, x + half)] as [number, number];
    })
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let lo = -1;
  let hi = -1;
  for (const [a, b] of intervals) {
    if (a > hi) {
      if (hi > lo) total += hi - lo;
      lo = a;
      hi = b;
    } else if (b > hi) hi = b;
  }
  if (hi > lo) total += hi - lo;
  return total;
}

// ---------------------------------------------------------------- readouts

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function superscriptInt(k: number): string {
  return (k < 0 ? '⁻' : '') + String(Math.abs(k)).split('').map((c) => SUPERSCRIPTS[Number(c)]).join('');
}

/**
 * A real number for a readout: fixed decimals below 10 000 in size, otherwise "1.23 × 10⁹", with a
 * real minus sign. "—" for anything not finite.
 */
export function formatReal(y: number, decimals = 3): string {
  if (!Number.isFinite(y)) return '—';
  const sign = y < 0 ? '−' : '';
  const a = Math.abs(y);
  if (a < 1e4) {
    const s = a.toFixed(decimals);
    return Number(s) === 0 ? s : sign + s;
  }
  const e = Math.floor(Math.log10(a));
  let m = a / Math.pow(10, e);
  let exp = e;
  if (Number(m.toFixed(2)) >= 10) {
    m /= 10;
    exp += 1;
  }
  return `${sign}${m.toFixed(2)} × 10${superscriptInt(exp)}`;
}

/** A huge whole number for a readout: written out with thin spaces up to 30 digits, else "about 1.01 × 10²⁰⁰". */
export function approxBig(x: bigint): string {
  const s = x.toString();
  if (s.length <= 30) return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const lead = Number(`${s[0]}.${s.slice(1, 4)}`);
  // Round the leading digits to two decimals without carrying into a new digit count beyond 9.99.
  const m = Math.floor(lead * 100) / 100;
  return `about ${m.toFixed(2)} × 10${superscriptInt(s.length - 1)}`;
}

function scientific(a: number): string {
  let e = Math.floor(Math.log10(a));
  let m = a / Math.pow(10, e);
  if (Number(m.toFixed(2)) >= 10) {
    m /= 10;
    e += 1;
  }
  return `${m.toFixed(2)} × 10${superscriptInt(e)}`;
}

/** A point of (0, 1) for a readout, written so that closeness to an end stays visible: "0.8000", "1.00 × 10⁻⁷", "1 − 3.05 × 10⁻⁵". */
export function formatUnit(x: number): string {
  if (!(x > 0 && x < 1)) return '—';
  if (x < 1e-4) return scientific(x);
  if (1 - x < 1e-4) return `1 − ${scientific(1 - x)}`;
  return x.toFixed(4);
}
