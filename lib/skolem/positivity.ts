/**
 * The Positivity Problem: is u(n) ≥ 0 for every n?
 *
 * A checker that decides the cases an elementary argument can settle, and says which case it is in
 * otherwise:
 *  - no positive real root among the dominant roots: the sequence is negative infinitely often (Bell
 *    and Gerhold, Israel J. Math. 157, 2007), so it is not positive, and an exact search finds the
 *    first negative term;
 *  - a single positive real dominant root ρ whose coefficient polynomial has a positive leading
 *    coefficient: the sequence is positive from an explicit threshold N on, and an exact check below
 *    N decides positivity;
 *  - the same with a negative leading coefficient: eventually negative;
 *  - ρ shares its modulus with complex roots: the hard case, where Ouaknine and Worrell (SODA 2014)
 *    need Baker’s theorem at orders up to 5, and which this checker does not decide;
 *  - degenerate sequences are split into non-degenerate subsequences u(Ln + r) first.
 *
 * Also here: the order-6 sequence behind Ouaknine and Worrell’s hardness result, run exactly and
 * with a 60-digit value of θ/2π, and the reduction of Skolem to Positivity through u(n)² − 1.
 */
import { ONE, ZERO, sign } from './bigint';
import { type ClosedFormTerm, closedForm, findRecurrence, squaredRecurrence } from './closed-form';
import { cabs } from './complex';
import { analyseDegeneracy, subsequence } from './degenerate';
import { type Recurrence, makeRecurrence, order, terms } from './recurrence';
import { groupByModulus } from './roots';

/* ------------------------------------------------------------------ */
/* Minimal recurrences                                                 */
/* ------------------------------------------------------------------ */

/**
 * The shortest recurrence the sequence satisfies, found exactly by Berlekamp–Massey on 2k + 2 terms
 * (by Fatou’s lemma its coefficients are integers). Null for the zero sequence.
 */
export function minimalOf(rec: Recurrence): Recurrence | null {
  const k = order(rec);
  const vals = terms(rec, 2 * k + 2, 1e6).values;
  if (vals.every((v) => v === ZERO)) return null;
  const found = findRecurrence(vals);
  if (!found.coeffs || found.order === 0 || found.order >= k) return rec;
  return makeRecurrence(found.coeffs, vals.slice(0, found.order));
}

/** The first n < values.length with values[n] < 0 (or ≤ 0 when strict), or null. */
export function firstNegative(values: readonly bigint[], strict = false): number | null {
  for (let n = 0; n < values.length; n++) if (strict ? values[n] <= ZERO : values[n] < ZERO) return n;
  return null;
}

/* ------------------------------------------------------------------ */
/* The positivity checker                                              */
/* ------------------------------------------------------------------ */

export type PositivityCase =
  /** Every term is zero. */
  | 'zero'
  /** Zero from some index on, after finitely many nonzero leading terms. */
  | 'eventually-zero'
  /** One positive real root strictly dominates. */
  | 'dominant-positive'
  /** No positive real root among the dominant roots (Bell and Gerhold). */
  | 'no-positive-dominant'
  /** A positive real root ties with complex roots of the same modulus. */
  | 'tie'
  /** Split into non-degenerate subsequences. */
  | 'degenerate'
  /** The closed form could not be computed. */
  | 'unsupported';

type PositivityStatus =
  /** Proved: every term is ≥ 0 (or > 0 when strict). */
  | 'positive'
  /** A negative term was found (exact), or is guaranteed to exist. */
  | 'not-positive'
  /** Proved positive from `threshold` on; the terms below it were not all checked. */
  | 'ultimately-positive'
  /** The elementary methods here do not decide this case. */
  | 'undecided';

export interface PositivityReport {
  status: PositivityStatus;
  case: PositivityCase;
  strict: boolean;
  /** An exact witness: the first n with u(n) < 0 (≤ 0 when strict), if one was found. */
  firstNegative: number | null;
  /** Terms beyond this are certainly positive (from the closed form), when computed. */
  threshold: number | null;
  /** Terms u(0), …, u(checkedTo − 1) were checked exactly. */
  checkedTo: number;
  /** Largest modulus of a characteristic root, and the ratio of the next modulus to it. */
  dominantModulus: number | null;
  ratio: number | null;
  /** For a degenerate sequence: the period and the verdict on each subsequence u(Ln + r). */
  period: number;
  pieces: PositivityReport[];
}

const EXACT_CAP = 4000;

/** |P|(n) = Σ |c_j| n^j for the coefficient polynomial of one root. */
function absPoly(part: ClosedFormTerm, n: number): number {
  let s = 0;
  for (let j = part.poly.length - 1; j >= 0; j--) s = s * n + cabs(part.poly[j]);
  return s;
}

/**
 * The threshold for a single positive real dominant root ρ with coefficient polynomial
 * P(n) = c₀ + … + c_d n^d, c_d > 0. Divide everything by n^d ρⁿ:
 *   P(n)/n^d ≥ L(n) = c_d − Σ_{j<d} |c_j| n^(j−d),                  increasing in n;
 *   |rest(n)|/(n^d ρⁿ) ≤ B(n) = Σᵢ |Pᵢ|(n)·n^(−d)·qᵢⁿ,  qᵢ = |λᵢ|/ρ < 1.
 * Each term n^(e−d)·qⁿ of B decreases once n ≥ (e − d)/ln(1/q). So from n₀ on L rises and B falls,
 * and the first N ≥ n₀ with L(N) > 2·B(N) is a threshold (the factor 2 absorbs rounding in the
 * floating-point coefficients). Found by doubling, then bisection. Null if beyond `cap`.
 */
function positivityThreshold(dominant: ClosedFormTerm, rest: readonly ClosedFormTerm[], cap = 1e12): number | null {
  const rho = dominant.root.modulus;
  const c = dominant.poly.map((z) => z.re);
  const d = c.length - 1;
  const lead = c[d];
  if (!(lead > 0)) return null;
  let n0 = 1;
  for (const part of rest) {
    const q = part.root.modulus / rho;
    if (q <= 0) continue;
    const e = part.poly.length - 1;
    if (e > d) n0 = Math.max(n0, Math.ceil((e - d) / Math.log(1 / q)));
  }
  // Compare in logarithms so that nothing overflows.
  const holds = (n: number): boolean => {
    let L = lead;
    for (let j = 0; j < d; j++) L -= Math.abs(c[j]) * n ** (j - d);
    if (!(L > 0)) return false;
    let logB = -Infinity;
    for (const part of rest) {
      const m = absPoly(part, n);
      if (m === 0) continue;
      const q = part.root.modulus / rho;
      const t = q === 0 ? -Infinity : Math.log(m) - d * Math.log(n) + n * Math.log(q);
      logB = logB === -Infinity ? t : Math.max(logB, t) + Math.log1p(Math.exp(-Math.abs(logB - t)));
    }
    return Math.log(L) > Math.LN2 + logB;
  };
  if (holds(n0)) return n0;
  let lo = n0;
  let hi = Math.max(2 * n0, n0 + 1);
  while (!holds(hi)) {
    lo = hi;
    hi *= 2;
    if (hi > cap) return null;
  }
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (holds(mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

function report(partial: Partial<PositivityReport> & Pick<PositivityReport, 'status' | 'case' | 'strict' | 'checkedTo'>): PositivityReport {
  return { firstNegative: null, threshold: null, dominantModulus: null, ratio: null, period: 1, pieces: [], ...partial };
}

/**
 * Decide positivity (u(n) ≥ 0 for all n, or u(n) > 0 when `strict`) where an elementary argument
 * can, and otherwise say which case the sequence is in. Every witness is exact.
 */
export function analysePositivity(rec: Recurrence, { strict = false, search = 600 }: { strict?: boolean; search?: number } = {}): PositivityReport {
  const exact = terms(rec, search, 3000).values;
  const witness = firstNegative(exact, strict);
  const minimal = minimalOf(rec);
  if (!minimal) {
    return report({ status: strict ? 'not-positive' : 'positive', case: 'zero', strict, firstNegative: strict ? 0 : null, checkedTo: exact.length });
  }
  // A root at 0: drop the leading terms the closed form misses, then analyse the shifted sequence.
  const k = order(minimal);
  let s = 0;
  while (s < k && minimal.coeffs[k - 1 - s] === ZERO) s++;
  if (s > 0) {
    if (s === k) {
      // u is zero from n = k on: only the first k terms matter.
      const head = exact.slice(0, k);
      const neg = firstNegative(head, strict);
      const zeroTail = strict ? k : null;
      const first = neg ?? zeroTail;
      return report({ status: first === null ? 'positive' : 'not-positive', case: 'eventually-zero', strict, firstNegative: first, threshold: k, checkedTo: exact.length });
    }
    const shifted = makeRecurrence(minimal.coeffs.slice(0, k - s), terms(minimal, s + k - s, 1e6).values.slice(s, s + k - s));
    const inner = analysePositivity(shifted, { strict, search: Math.max(0, search - s) });
    const head = firstNegative(exact.slice(0, s), strict);
    return { ...inner, firstNegative: head ?? (inner.firstNegative === null ? null : inner.firstNegative + s), status: head !== null ? 'not-positive' : inner.status, threshold: inner.threshold === null ? null : inner.threshold + s, checkedTo: exact.length };
  }

  const deg = analyseDegeneracy(minimal.coeffs);
  if (deg.degenerate) {
    if (!deg.periodVerified || deg.period > 60) {
      return report({ status: witness === null ? 'undecided' : 'not-positive', case: 'degenerate', strict, firstNegative: witness, checkedTo: exact.length, period: deg.period });
    }
    const L = deg.period;
    const pieces = Array.from({ length: L }, (_, r) => analysePositivity(subsequence(minimal, L, r), { strict, search: Math.ceil(search / L) + 4 }));
    // Map each piece’s witness back to an index of u.
    const witnesses = pieces.map((p, r) => (p.firstNegative === null ? null : r + L * p.firstNegative)).filter((x): x is number => x !== null);
    const first = witnesses.length ? Math.min(...witnesses) : witness;
    let status: PositivityStatus;
    if (first !== null || pieces.some((p) => p.status === 'not-positive')) status = 'not-positive';
    else if (pieces.every((p) => p.status === 'positive')) status = 'positive';
    else if (pieces.every((p) => p.status === 'positive' || p.status === 'ultimately-positive')) status = 'ultimately-positive';
    else status = 'undecided';
    const thresholds = pieces.map((p, r) => (p.threshold === null ? null : r + L * p.threshold));
    const threshold = thresholds.every((t) => t !== null) ? Math.max(...(thresholds as number[])) : null;
    return report({ status, case: 'degenerate', strict, firstNegative: first, threshold, checkedTo: exact.length, period: L, pieces });
  }

  const cf = closedForm(minimal);
  if (!cf) return report({ status: witness === null ? 'undecided' : 'not-positive', case: 'unsupported', strict, firstNegative: witness, checkedTo: exact.length });
  const groups = groupByModulus(cf.parts.map((p) => p.root));
  const top = groups[0];
  const dominantModulus = top[0].modulus;
  const ratio = groups.length > 1 ? groups[1][0].modulus / dominantModulus : 0;
  const isDominant = (part: ClosedFormTerm) => top.includes(part.root);
  const positiveReal = top.find((r) => r.z.im === 0 && r.z.re > 0);
  const base = { strict, dominantModulus, ratio };

  if (!positiveReal) {
    // Bell and Gerhold: negative infinitely often. The exact search usually finds a witness quickly.
    const more = witness === null ? firstNegative(terms(rec, EXACT_CAP, 3000).values, strict) : witness;
    return report({ ...base, status: 'not-positive', case: 'no-positive-dominant', firstNegative: more, checkedTo: more === null ? Math.min(EXACT_CAP, exact.length) : exact.length });
  }
  if (top.length > 1) {
    return report({ ...base, status: witness === null ? 'undecided' : 'not-positive', case: 'tie', firstNegative: witness, checkedTo: exact.length });
  }
  const dom = cf.parts.find(isDominant)!;
  const rest = cf.parts.filter((p) => !isDominant(p));
  const lead = dom.poly[dom.poly.length - 1].re;
  if (lead < 0) {
    // Eventually negative: a witness exists; search for it.
    const more = witness === null ? firstNegative(terms(rec, EXACT_CAP, 3000).values, strict) : witness;
    return report({ ...base, status: 'not-positive', case: 'dominant-positive', firstNegative: more, checkedTo: exact.length });
  }
  const threshold = positivityThreshold(dom, rest);
  if (witness !== null) return report({ ...base, status: 'not-positive', case: 'dominant-positive', firstNegative: witness, threshold, checkedTo: exact.length });
  if (threshold === null) return report({ ...base, status: 'undecided', case: 'dominant-positive', checkedTo: exact.length });
  if (threshold <= exact.length) return report({ ...base, status: 'positive', case: 'dominant-positive', threshold, checkedTo: exact.length });
  if (threshold <= EXACT_CAP) {
    const more = terms(rec, threshold, 20000);
    const neg = firstNegative(more.values, strict);
    if (!more.truncated) {
      return report({ ...base, status: neg === null ? 'positive' : 'not-positive', case: 'dominant-positive', firstNegative: neg, threshold, checkedTo: more.values.length });
    }
  }
  return report({ ...base, status: 'ultimately-positive', case: 'dominant-positive', threshold, checkedTo: exact.length });
}

/* ------------------------------------------------------------------ */
/* Ouaknine and Worrell’s order-6 sequence                             */
/* ------------------------------------------------------------------ */

/**
 * With λ = 3 + 4i (|λ| = 5) and integers b, c,
 *   u(n) = (n + c)·(5ⁿ − Re λⁿ) + b·Im λⁿ
 * is an integer sequence with characteristic roots 5, λ and λ̄, each of multiplicity 2: an integer
 * linear recurrence of order 6 with characteristic polynomial (x − 5)²(x² − 6x + 25)². Dividing by
 * 5ⁿ, with θ = arg λ,
 *   u(n)/5ⁿ = (n + c)(1 − cos nθ) + b·sin nθ.
 * This is the shape Ouaknine and Worrell (SODA 2014) use to show that deciding Positivity at order 6
 * would compute Diophantine constants of θ/2π, a transcendental number.
 */
export const OW_COEFFS: readonly number[] = [22, -231, 1460, -5775, 13750, -15625];

/** u(0), …, u(count − 1) exactly, from the Gaussian-integer powers of 3 + 4i. */
export function owTerms(count: number, b: number, c: number): bigint[] {
  const out: bigint[] = [];
  let five = ONE;
  let x = ONE; // Re λⁿ
  let y = ZERO; // Im λⁿ
  const B = BigInt(b);
  const C = BigInt(c);
  const three = BigInt(3);
  const four = BigInt(4);
  const fiveB = BigInt(5);
  for (let n = 0; n < count; n++) {
    out.push((BigInt(n) + C) * (five - x) + B * y);
    const nx = three * x - four * y;
    const ny = four * x + three * y;
    x = nx;
    y = ny;
    five *= fiveB;
  }
  return out;
}

export const owRecurrence = (b: number, c: number): Recurrence => makeRecurrence(OW_COEFFS, owTerms(6, b, c));

/** atan(1/m)·10^digits as an integer, by the alternating series Σ (−1)ʲ / ((2j + 1)m^(2j+1)). */
function atanInvScaled(m: number, scale: bigint): bigint {
  const M = BigInt(m);
  const M2 = M * M;
  let power = scale / M; // scale / m^(2j+1)
  let sum = ZERO;
  let j = 0;
  while (power !== ZERO) {
    const term = power / BigInt(2 * j + 1);
    sum += j % 2 === 0 ? term : -term;
    power /= M2;
    j++;
  }
  return sum;
}

/** Digits kept in θ/2π. With n below 10¹⁰ the products n·t keep at least 45 correct digits. */
export const OW_DIGITS = 60;
const GUARD = 10;
const OW_SCALE = BigInt(10) ** BigInt(OW_DIGITS);

/**
 * t = θ/2π for θ = arg(3 + 4i), scaled by 10^60. Since 3 + 4i = (2 + i)², θ = 2·atan(1/2), so
 * t = atan(1/2)/π, with π from Machin’s formula π = 16·atan(1/5) − 4·atan(1/239). Ten guard digits.
 */
export const OW_T: bigint = (() => {
  const big = BigInt(10) ** BigInt(OW_DIGITS + GUARD);
  const pi = BigInt(16) * atanInvScaled(5, big) - BigInt(4) * atanInvScaled(239, big);
  return (atanInvScaled(2, big) * OW_SCALE) / pi;
})();

/** The signed distance δ from n·t to the nearest integer, in [−½, ½). */
export function owDelta(n: number): number {
  let r = (BigInt(n) * OW_T) % OW_SCALE;
  if (r * BigInt(2) >= OW_SCALE) r -= OW_SCALE;
  // r/10^60 to double precision: keep 17 significant digits.
  return Number(r / BigInt(10) ** BigInt(OW_DIGITS - 20)) / 1e20;
}

/**
 * u(n) < 0 exactly when (n + c)·tan(πδₙ) lies strictly between 0 and −b. Proof: with x = πδₙ, nθ is
 * congruent to 2x mod 2π, and u(n)/5ⁿ = 2 sin x·((n + c)·sin x + b·cos x); dividing by cos x > 0,
 * the sign is that of sin x·((n + c)·tan x + b). Returns y = (n + c)·tan(πδₙ).
 */
export function owStatistic(n: number, c: number): number {
  return (n + c) * Math.tan(Math.PI * owDelta(n));
}

export type OwSign = 'negative' | 'nonnegative' | 'too-close';

/** The sign of u(n) from the statistic, with a margin; 'too-close' when rounding could flip it. */
export function owSignFloat(n: number, b: number, c: number): OwSign {
  if (n === 0) return 'nonnegative';
  const y = owStatistic(n, c);
  const lo = Math.min(0, -b);
  const hi = Math.max(0, -b);
  const tol = 1e-9 * Math.max(1, Math.abs(b), Math.abs(y));
  if (Math.abs(y - lo) < tol || Math.abs(y - hi) < tol) return 'too-close';
  return y > lo && y < hi ? 'negative' : 'nonnegative';
}

interface OwPoint {
  n: number;
  /** (n + c)·tan(πδₙ). */
  y: number;
  negative: boolean;
}

export interface OwScan {
  b: number;
  c: number;
  /** Every n below this has been classified. */
  next: number;
  /** Indices up to this were decided by exact BigInt arithmetic. */
  exactTo: number;
  /** n with |y| < OW_CLOSE: the close approaches (Dirichlet’s theorem guarantees infinitely many). */
  close: OwPoint[];
  firstNegative: number | null;
  negatives: number;
  tooClose: number[];
  /** The closest approach to 0 from the negative-window side so far: min |y| with y on that side. */
  bestSameSide: OwPoint | null;
}

/** Close approaches recorded: |y| below this. */
export const OW_CLOSE = 7;

/** Exact signs are computed for n below this. */
export const OW_EXACT_LIMIT = 1500;

export function newOwScan(b: number, c: number): OwScan {
  const exact = owTerms(OW_EXACT_LIMIT, b, c);
  const scan: OwScan = { b, c, next: 0, exactTo: OW_EXACT_LIMIT, close: [], firstNegative: null, negatives: 0, tooClose: [], bestSameSide: null };
  for (let n = 0; n < OW_EXACT_LIMIT; n++) {
    const negative = exact[n] < ZERO;
    record(scan, n, negative);
  }
  scan.next = OW_EXACT_LIMIT;
  return scan;
}

function record(scan: OwScan, n: number, negative: boolean) {
  if (negative) {
    scan.negatives++;
    if (scan.firstNegative === null) scan.firstNegative = n;
  }
  if (n === 0) return;
  const y = owStatistic(n, scan.c);
  const sameSide = scan.b >= 0 ? y < 0 : y > 0;
  if (Math.abs(y) < OW_CLOSE) scan.close.push({ n, y, negative });
  if (sameSide && (!scan.bestSameSide || Math.abs(y) < Math.abs(scan.bestSameSide.y))) scan.bestSameSide = { n, y, negative };
}

/** Classify `count` more indices in floating point (via the 60-digit t). Mutates the scan. */
export function advanceOwScan(scan: OwScan, count: number): OwScan {
  const end = scan.next + count;
  for (let n = scan.next; n < end; n++) {
    const s = owSignFloat(n, scan.b, scan.c);
    if (s === 'too-close') scan.tooClose.push(n);
    record(scan, n, s === 'negative');
  }
  scan.next = end;
  return scan;
}

/* ------------------------------------------------------------------ */
/* Skolem reduces to Positivity                                        */
/* ------------------------------------------------------------------ */

export interface SkolemViaPositivity {
  /** Order of u. */
  order: number;
  /** The recurrence of u(n)², found by Berlekamp–Massey: order at most k(k + 1)/2. */
  squareCoeffs: bigint[] | null;
  squareOrder: number;
  /** The recurrence of w(n) = u(n)² − 1; null when w is identically zero. */
  w: Recurrence | null;
  /**
   * True when u(n)² = 1 for every n (u ≡ 1, u = (−1)ⁿ and the like): w is identically zero, so
   * w ≥ 0 trivially and u is never zero.
   */
  wIdenticallyZero: boolean;
  /** The positivity verdict on w: w(n) ≥ 0 for all n exactly when u has no zero. */
  positivity: PositivityReport | null;
  /** The first zero of u, which is the first n with w(n) < 0. */
  firstZero: number | null;
  /** True when w’s order is above W_ORDER_LIMIT and the checker was not run on it. */
  tooLarge: boolean;
}

/**
 * The largest order of w that the checker is run on. Beyond it the exact degeneracy test (a
 * characteristic polynomial of a matrix power for every candidate order) takes seconds in the browser.
 */
export const W_ORDER_LIMIT = 6;

/**
 * u(n) is an integer, so u(n) ≠ 0 exactly when u(n)² ≥ 1, that is w(n) = u(n)² − 1 ≥ 0. The square
 * of a recurrence of order k satisfies one of order at most k(k + 1)/2 (its roots are the products
 * λᵢλⱼ), and subtracting 1 adds at most the root 1. So a Positivity algorithm for order
 * k(k + 1)/2 + 1 would decide Skolem at order k.
 */
export function skolemViaPositivity(rec: Recurrence): SkolemViaPositivity {
  const k = order(rec);
  const sq = squaredRecurrence(rec);
  const need = 2 * (k * (k + 1) / 2 + 1) + 4;
  const wTerms = terms(rec, need, 1e6).values.map((v) => v * v - ONE);
  // w has order at most k(k + 1)/2 + 1, so `need` zero terms (more than twice that) force w ≡ 0.
  const wIdenticallyZero = wTerms.every((v) => v === ZERO);
  const found = findRecurrence(wTerms);
  const w = !wIdenticallyZero && found.coeffs && found.order > 0 ? makeRecurrence(found.coeffs, wTerms.slice(0, found.order)) : null;
  const tooLarge = w !== null && w.coeffs.length > W_ORDER_LIMIT;
  const positivity = w && !tooLarge ? analysePositivity(w, { search: 400 }) : null;
  const zeroAt = terms(rec, 400, 3000).values.findIndex((v) => sign(v) === 0);
  return {
    order: k,
    squareCoeffs: sq.coeffs,
    squareOrder: sq.order,
    w,
    wIdenticallyZero,
    positivity,
    firstZero: zeroAt < 0 ? (positivity?.firstNegative ?? null) : zeroAt,
    tooLarge,
  };
}
