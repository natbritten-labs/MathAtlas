/**
 * Dominant roots: when one characteristic root outgrows all the others, the sequence is eventually
 * nonzero, and an explicit threshold says from when.
 *
 * Write the closed form as u(n) = D(n) + R(n), where D(n) = P(n)·λⁿ is the part of a single real
 * root λ of largest modulus and R(n) collects every other root. Divide by n^d·|λ|ⁿ, d = deg P:
 *   |D(n)| / (n^d|λ|ⁿ) ≥ L(n) = |c_d| − Σ_{j<d} |c_j|·n^(j−d),                       (increasing in n)
 *   |R(n)| / (n^d|λ|ⁿ) ≤ B(n) = Σᵢ Σⱼ |c_ij|·n^(j−d)·ρᵢⁿ,  ρᵢ = |λᵢ|/|λ| < 1.
 * Each term n^e·ρⁿ of B decreases once n ≥ e/ln(1/ρ), so past n₀ = max(1, ⌈e/ln(1/ρ)⌉) the lower
 * bound only rises and the upper bound only falls. The first N ≥ n₀ with L(N) > B(N) is therefore a
 * threshold: for every n ≥ N, |D(n)| > |R(n)|, so u(n) ≠ 0 and u(n) has the sign of D(n). Every
 * zero of u is below N, and an exact search below N finds them all.
 *
 * The closed-form coefficients are floating point, so the comparison keeps a relative margin; the
 * tests check every threshold against exact BigInt terms well beyond it.
 *
 * The sequence is first replaced by its minimal recurrence (Berlekamp–Massey on exact terms), so a
 * root whose coefficient vanishes exactly cannot pose as the dominant one.
 */
import { ZERO, log10Abs, sign } from './bigint';
import { type ClosedForm, type ClosedFormTerm, closedForm, findRecurrence } from './closed-form';
import { cabs, cpow } from './complex';
import { ModularZeroSearch, type Recurrence, makeRecurrence, nthTerm, order, terms } from './recurrence';
import { type Root, groupByModulus } from './roots';

/** The minimal recurrence of the sequence (order 0, as null, for the zero sequence). */
export function minimalRecurrence(rec: Recurrence): Recurrence | null {
  const k = order(rec);
  const vals = terms(rec, 2 * k + 2, 1e6).values;
  if (vals.every((v) => v === ZERO)) return null;
  const found = findRecurrence(vals);
  if (!found.coeffs || found.order === 0 || found.order >= k) return rec;
  return makeRecurrence(found.coeffs, vals.slice(0, found.order));
}

export type DominantKind =
  /** Every term is zero. */
  | 'zero'
  /** A characteristic root at 0 (a_k = 0): the closed form holds only from some n on. */
  | 'root-at-zero'
  /** One real root strictly dominates: the case of this file. */
  | 'single-real'
  /** A complex-conjugate pair dominates, alone on its circle. */
  | 'conjugate-pair'
  /** Three or more roots share the largest modulus. */
  | 'crowded';

export interface DominantAnalysis {
  kind: DominantKind;
  /** The minimal recurrence the analysis ran on. */
  minimal: Recurrence | null;
  cf: ClosedForm | null;
  /** The parts of the dominant roots, and of the rest. */
  dominant: ClosedFormTerm[];
  rest: ClosedFormTerm[];
  /** Largest modulus among the other roots, divided by the dominant modulus (0 if there are none). */
  rho: number;
  /** For 'single-real': u(n) ≠ 0 for every n ≥ threshold; null if it lies beyond `cap`. */
  threshold: number | null;
  /** deg P of the dominant part. */
  degree: number;
}

/** Coefficients below this, relative to the largest, count as rounding error. */
const TINY = 1e-10;

function trimPoly(part: ClosedFormTerm): number[] {
  const mags = part.poly.map((c) => cabs(c));
  return mags;
}

function degreeOf(mags: number[], scale: number): number {
  for (let j = mags.length - 1; j >= 0; j--) if (mags[j] > TINY * scale) return j;
  return 0;
}

export interface ThresholdData {
  /** |c_j| of the dominant part, j = 0…d. */
  lead: number[];
  degree: number;
  /** For each other root: ρᵢ and |c_ij|. */
  others: { rho: number; mags: number[] }[];
}

/** L(n), the lower bound for |D(n)|/(n^d|λ|ⁿ). */
export function lowerScaled(t: ThresholdData, n: number): number {
  const d = t.degree;
  let s = t.lead[d];
  for (let j = 0; j < d; j++) s -= t.lead[j] * n ** (j - d);
  return s;
}

/** B(n), the upper bound for |R(n)|/(n^d|λ|ⁿ). */
export function upperScaled(t: ThresholdData, n: number): number {
  const d = t.degree;
  let s = 0;
  for (const o of t.others) {
    const decay = Math.exp(n * Math.log(o.rho));
    if (decay === 0) continue;
    o.mags.forEach((m, j) => {
      if (m === 0) return;
      // n^(j−d) at n = 0 only arises when d = 0, where 0⁰ = 1 and 0^j = 0.
      s += m * (n === 0 ? (j === 0 ? 1 : 0) : n ** (j - d)) * decay;
    });
  }
  return s;
}

/** The comparison with a safety margin for floating-point coefficients. */
const beats = (t: ThresholdData, n: number) => lowerScaled(t, n) > upperScaled(t, n) * (1 + 1e-6) + 1e-9 * t.lead[t.degree];

/**
 * The least N such that the bounds prove |D(n)| > |R(n)| for every n ≥ N, or null beyond `cap`.
 * Past n₀ the comparison is monotone, so a doubling search and a bisection find the first N there;
 * then N steps down while each smaller n still satisfies the inequality on its own.
 */
export function thresholdFrom(t: ThresholdData, cap = 1e12): number | null {
  const d = t.degree;
  let n0 = d === 0 ? 0 : 1;
  for (const o of t.others) {
    const a = -Math.log(o.rho);
    if (!(a > 0)) return null;
    o.mags.forEach((m, j) => {
      if (m > 0 && j > d) n0 = Math.max(n0, Math.ceil((j - d) / a));
    });
  }
  let hi = Math.max(n0, 1);
  if (!beats(t, n0)) {
    while (!beats(t, hi)) {
      hi *= 2;
      if (hi > cap) return null;
    }
    let lo = Math.max(n0, Math.floor(hi / 2));
    // beats(lo) is false (or lo = n0, also false), beats(hi) is true.
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (beats(t, mid)) hi = mid;
      else lo = mid;
    }
  } else hi = n0;
  let N = hi;
  const floor = d === 0 ? 0 : 1;
  while (N - 1 >= floor && beats(t, N - 1)) N--;
  return N;
}

/** Analyse the dominant-root structure and, for a single real dominant root, compute the threshold. */
export function analyseDominant(rec: Recurrence, cap = 1e12): DominantAnalysis {
  const minimal = minimalRecurrence(rec);
  const empty = { cf: null, dominant: [], rest: [], rho: 0, threshold: null, degree: 0 };
  if (!minimal) return { kind: 'zero', minimal: null, ...empty };
  const cf = closedForm(minimal);
  if (!cf) return { kind: 'root-at-zero', minimal, ...empty };
  const groups = groupByModulus(cf.parts.map((p) => p.root));
  const top = new Set<Root>(groups[0]);
  const dominant = cf.parts.filter((p) => top.has(p.root));
  const rest = cf.parts.filter((p) => !top.has(p.root));
  const M = dominant[0].root.modulus;
  const rho = rest.length ? Math.max(...rest.map((p) => p.root.modulus)) / M : 0;
  const kind: DominantKind =
    dominant.length === 1 && dominant[0].root.z.im === 0 ? 'single-real' : dominant.length === 2 && dominant[0].root.z.im !== 0 ? 'conjugate-pair' : 'crowded';
  if (kind !== 'single-real') return { kind, minimal, cf, dominant, rest, rho, threshold: null, degree: dominant[0].root.multiplicity - 1 };
  const data = thresholdData(dominant[0], rest);
  return { kind, minimal, cf, dominant, rest, rho, threshold: thresholdFrom(data, cap), degree: data.degree };
}

export function thresholdData(dom: ClosedFormTerm, rest: readonly ClosedFormTerm[]): ThresholdData {
  const lead = trimPoly(dom);
  const scale = Math.max(...lead, ...rest.flatMap(trimPoly));
  const degree = degreeOf(lead, scale);
  const M = dom.root.modulus;
  return {
    lead: lead.slice(0, degree + 1),
    degree,
    others: rest.map((p) => ({ rho: p.root.modulus / M, mags: trimPoly(p).map((m) => (m > TINY * scale ? m : 0)) })),
  };
}

/* ------------------------------------------------------------------ */
/* Sizes of the parts, in log₁₀, for plotting                          */
/* ------------------------------------------------------------------ */

/** log₁₀|P(n)| for one part (−Infinity when it vanishes). */
export function log10PolyAt(part: ClosedFormTerm, n: number): number {
  let re = 0;
  let im = 0;
  for (let j = part.poly.length - 1; j >= 0; j--) {
    re = re * n + part.poly[j].re;
    im = im * n + part.poly[j].im;
  }
  const m = Math.hypot(re, im);
  return m > 0 ? Math.log10(m) : -Infinity;
}

/** log₁₀ of the dominant part’s size, |P(n)|·|λ|ⁿ, summed over the dominant roots’ moduli. */
export function log10DominantSize(a: DominantAnalysis, n: number): number {
  return log10SumOfParts(a.dominant, n);
}

/** log₁₀ of Σ|Pᵢ(n)|·|λᵢ|ⁿ over the rest: the bound on |R(n)|. */
export function log10RestBound(a: DominantAnalysis, n: number): number {
  return log10SumOfParts(a.rest, n, true);
}

function log10SumOfParts(parts: readonly ClosedFormTerm[], n: number, triangle = false): number {
  const logs = parts.map((p) => {
    if (!triangle) return log10PolyAt(p, n) + n * Math.log10(p.root.modulus);
    // The triangle-inequality bound Σⱼ|c_j|nʲ.
    let s = 0;
    p.poly.forEach((c, j) => (s += cabs(c) * n ** j));
    return (s > 0 ? Math.log10(s) : -Infinity) + n * Math.log10(p.root.modulus);
  });
  const m = Math.max(...logs);
  if (!Number.isFinite(m)) return -Infinity;
  return m + Math.log10(logs.reduce((s, l) => s + 10 ** (l - m), 0));
}

/** log₁₀ of |Pᵢ(n)λᵢⁿ| / |D(n)| for each part of the rest: how small each is next to the dominant part. */
export function relativeSizes(a: DominantAnalysis, n: number): number[] {
  const d = log10DominantSize(a, n);
  return a.rest.map((p) => log10PolyAt(p, n) + n * Math.log10(p.root.modulus) - d);
}

/** The dominant part D(n) = P(n)λⁿ of a single real root, as sign and log₁₀|D(n)|. */
export function dominantValue(a: DominantAnalysis, n: number): { sign: number; log10: number } {
  const part = a.dominant[0];
  let re = 0;
  for (let j = part.poly.length - 1; j >= 0; j--) re = re * n + part.poly[j].re;
  const lam = part.root.z.re;
  const s = Math.sign(re) * (lam < 0 && n % 2 === 1 ? -1 : 1);
  return { sign: s, log10: re === 0 ? -Infinity : Math.log10(Math.abs(re)) + n * Math.log10(Math.abs(lam)) };
}

/** u(n)/D(n) from an exact term, accurate to double precision. */
export function ratioToDominant(a: DominantAnalysis, n: number, un: bigint): number {
  const d = dominantValue(a, n);
  if (un === ZERO) return 0;
  if (!Number.isFinite(d.log10)) return Infinity;
  return sign(un) * d.sign * 10 ** (log10Abs(un) - d.log10);
}

/**
 * R(n)/D(n) for a single real dominant root, as a real number: the other parts relative to the
 * dominant one. Computed with every root scaled by the dominant modulus, so nothing overflows.
 */
export function restOverDominant(a: DominantAnalysis, n: number): number {
  if (a.kind !== 'single-real') return NaN;
  const dom = a.dominant[0];
  const M = dom.root.modulus;
  let d = 0;
  for (let j = dom.poly.length - 1; j >= 0; j--) d = d * n + dom.poly[j].re;
  if (dom.root.z.re < 0 && n % 2 === 1) d = -d;
  if (d === 0) return Infinity;
  let rest = 0;
  for (const p of a.rest) {
    const w = cpow({ re: p.root.z.re / M, im: p.root.z.im / M }, n);
    let re = 0;
    let im = 0;
    for (let j = p.poly.length - 1; j >= 0; j--) {
      re = re * n + p.poly[j].re;
      im = im * n + p.poly[j].im;
    }
    rest += re * w.re - im * w.im;
  }
  return rest / d;
}

export interface ZerosBelow {
  /** Zeros confirmed exactly. */
  zeros: number[];
  /** Indices that vanish modulo the four search primes but are too large to confirm exactly here. */
  unconfirmed: number[];
  /** How far the search went: min(N, cap). */
  searched: number;
}

/** Every zero below N, by the modular search of lib/skolem/recurrence (candidates confirmed exactly up to 20,000). */
export function zerosBelow(rec: Recurrence, N: number, cap = 200_000): ZerosBelow {
  const searched = Math.max(0, Math.min(N, cap));
  const s = new ModularZeroSearch(rec);
  s.advance(searched);
  const zeros: number[] = [];
  const unconfirmed: number[] = [];
  for (const n of s.candidates) {
    if (n > 20_000) unconfirmed.push(n);
    else if (nthTerm(rec, n) === ZERO) zeros.push(n);
  }
  return { zeros, unconfirmed, searched };
}

/**
 * A random recurrence of order 2 to 4 with coefficients and starting values in [−3, 3], a_k ≠ 0
 * and not every starting value zero. `rng` returns uniform numbers in [0, 1).
 */
export function randomRecurrence(rng: () => number): { coeffs: number[]; init: number[] } {
  const pick = () => Math.floor(rng() * 7) - 3;
  const k = 2 + Math.floor(rng() * 3);
  const coeffs = Array.from({ length: k }, pick);
  while (coeffs[k - 1] === 0) coeffs[k - 1] = pick();
  let init = Array.from({ length: k }, pick);
  while (init.every((v) => v === 0)) init = Array.from({ length: k }, pick);
  return { coeffs, init };
}

/* ------------------------------------------------------------------ */
/* Examples for the demos                                              */
/* ------------------------------------------------------------------ */

export interface LocalExample {
  id: string;
  label: string;
  coeffs: readonly number[];
  init: readonly number[];
  note: string;
  /** Every zero, recomputed in the tests (by exact search past the proved threshold). */
  zeros: readonly number[];
}

/** Recurrences with one real dominant root, found by searching small coefficients for this module. */
export const DOMINANT_EXAMPLES: readonly LocalExample[] = [
  {
    id: 'five-zeros',
    label: 'Five zeros',
    coeffs: [2, -2, 2],
    init: [0, 2, 1],
    note: 'A real root ≈ 1.54 dominates a complex pair of modulus ≈ 1.14; zeros at 0, 7, 9, 12 and 13, and the threshold is 14.',
    zeros: [0, 7, 9, 12, 13],
  },
  {
    id: 'padovan-type',
    label: 'Padovan-type',
    coeffs: [0, 1, 1],
    init: [-1, -1, 2],
    note: 'The Padovan recurrence u(n+3) = u(n+1) + u(n) with other starting values: zeros at 5, 9, 10 and 12.',
    zeros: [5, 9, 10, 12],
  },
  {
    id: 'close-ratio',
    label: 'Close race',
    coeffs: [-1, 2, 3],
    init: [-1, 0, 2],
    note: 'The next root is 0.9 times the size of the dominant one, so the threshold comes long after the only zero.',
    zeros: [1],
  },
  {
    id: 'double-root',
    label: 'Double root',
    coeffs: [3, 0, -4],
    init: [3, -5, 2],
    note: 'Characteristic polynomial (x − 2)²(x + 1): the dominant part is (an + b)·2ⁿ.',
    zeros: [],
  },
];
