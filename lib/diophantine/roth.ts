/**
 * The exponent race and Roth’s theorem, counted.
 *
 * For an algebraic number α of degree d, the best exponent μ for which |α − p/q| < q^(−μ) can have
 * infinitely many solutions was bounded by d (Liouville, 1844), d/2 + 1 (Thue, 1909), about 2√d
 * (Siegel, 1921, the minimum of d/(s + 1) + s over s), √(2d) (Dyson and Gelfond, 1947) and finally 2 + ε (Roth, 1955). This file holds
 * those exponents and a search that lists every reduced p/q up to a horizon whose exponent beats a
 * given μ, so that the count for each μ can be read off.
 */
import { convergents } from './cf';
import { log10Big } from './approx';
import { log10Error, toNumber, type Interval } from './real';

export type RaceId = 'liouville' | 'thue' | 'siegel' | 'dyson' | 'roth';

export interface RaceEntry {
  id: RaceId;
  who: string;
  year: number;
  formula: string;
  /** The exponent for degree d: no algebraic α of degree d has infinitely many p/q within q^(−μ) for μ above it. */
  exponent: (d: number) => number;
  effective: boolean;
}

/** Siegel’s exponent: the minimum over s = 1, …, d − 1 of d/(s + 1) + s, about 2√d for large d. */
export function siegelExponent(d: number): number {
  let best = d;
  for (let s = 1; s < d; s++) best = Math.min(best, d / (s + 1) + s);
  return best;
}

export const RACE: readonly RaceEntry[] = [
  { id: 'liouville', who: 'Liouville', year: 1844, formula: 'd', exponent: (d) => d, effective: true },
  { id: 'thue', who: 'Thue', year: 1909, formula: 'd/2 + 1', exponent: (d) => d / 2 + 1, effective: false },
  { id: 'siegel', who: 'Siegel', year: 1921, formula: 'min d/(s+1) + s ≈ 2√d', exponent: siegelExponent, effective: false },
  { id: 'dyson', who: 'Dyson, Gelfond', year: 1947, formula: '√(2d)', exponent: (d) => Math.sqrt(2 * d), effective: false },
  { id: 'roth', who: 'Roth', year: 1955, formula: '2', exponent: () => 2, effective: false },
];

/** The best exponent known by a given year for degree d (Liouville’s d is always available). */
export function bestExponentBy(year: number, d: number): { entry: RaceEntry; value: number } {
  const dd = Math.max(2, Math.min(1000, Math.floor(Number.isFinite(d) ? d : 2)));
  const y = Number.isFinite(year) ? year : 1844;
  let best = { entry: RACE[0], value: RACE[0].exponent(dd) };
  for (const e of RACE) {
    if (e.year > y) continue;
    const v = e.exponent(dd);
    if (v < best.value - 1e-12) best = { entry: e, value: v };
  }
  return best;
}

/** The smallest exponent accepted by the search; below it the brute-force range would explode. */
export const ROTH_MU_MIN = 2.05;
/** Brute force covers every q up to here: 2^(1/(μ − 2)) for μ = 2.05 is 2²⁰. */
export const MAX_ROTH_BRUTE = 1 << 20;
export const MAX_ROTH_HORIZON = 100;

export interface RothSolution {
  p: bigint;
  q: bigint;
  log10q: number;
  /** −log|α − p/q| / log q, computed exactly from the interval. */
  exponent: number;
  /** Whether p/q is a convergent of α. */
  convergent: boolean;
}

export interface RothSearch {
  solutions: RothSolution[];
  muMin: number;
  bruteLimit: number;
  horizonLog10: number;
  /** log₁₀ of the largest q certainly examined. */
  reachedLog10: number;
  /** True when every q up to the horizon was covered (by brute force or by Legendre’s criterion). */
  complete: boolean;
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < BigInt(0) ? -a : a;
  b = b < BigInt(0) ? -b : b;
  while (b !== BigInt(0)) [a, b] = [b, a % b];
  return a;
}

/**
 * Every reduced p/q with 2 ≤ q ≤ 10^log10Q whose exponent exceeds muMin (≥ ROTH_MU_MIN).
 *
 * Below q₀ = 2^(1/(muMin − 2)) every q is tried: a double-precision filter (q·α is accurate to
 * about 10⁻¹⁰ for q ≤ 2²⁰, far inside the threshold q^(1−μ)) picks candidates, and each candidate
 * is confirmed exactly from the interval. Above q₀, Legendre’s theorem says only convergents can
 * qualify, and those are checked while the interval has enough digits (about 2·log₁₀ q + 8).
 */
export function rothSolutions(alpha: Interval, terms: readonly bigint[], muMin: number, log10Q: number): RothSearch {
  const m = Number.isFinite(muMin) ? Math.max(ROTH_MU_MIN, Math.min(20, muMin)) : ROTH_MU_MIN;
  const L = Number.isFinite(log10Q) ? Math.max(1, Math.min(MAX_ROTH_HORIZON, log10Q)) : 3;
  const q0 = 2 ** (1 / (m - 2));
  const bruteLimit = Math.max(2, Math.min(MAX_ROTH_BRUTE, Math.floor(q0) + 1, Math.floor(10 ** Math.min(L, 7))));
  const conv = convergents(terms);
  const convKeys = new Set(conv.map((c) => `${c.p}/${c.q}`));
  const solutions: RothSolution[] = [];
  const seen = new Set<string>();
  const consider = (p: bigint, q: bigint) => {
    const key = `${p}/${q}`;
    if (seen.has(key) || gcd(p, q) !== BigInt(1)) return;
    const le = log10Error(alpha, p, q);
    if (!Number.isFinite(le)) return;
    const lq = log10Big(q);
    const exponent = -le / lq;
    if (exponent > m) {
      seen.add(key);
      solutions.push({ p, q, log10q: lq, exponent, convergent: convKeys.has(key) });
    }
  };

  const a = toNumber(alpha);
  for (let q = 2; q <= bruteLimit; q++) {
    const x = q * a;
    const p = Math.round(x);
    if (Math.abs(x - p) < 1.001 * q ** (1 - m) + 1e-9) consider(BigInt(p), BigInt(q));
  }

  const scaleDigits = alpha.scale.toString().length - 1;
  let reached = Math.log10(bruteLimit);
  let passedHorizon = bruteLimit >= 10 ** L;
  for (const c of conv) {
    const lq = log10Big(c.q);
    if (lq > L) {
      passedHorizon = true;
      break;
    }
    if (2 * lq + 8 > scaleDigits) break;
    if (c.q > BigInt(bruteLimit)) consider(c.p, c.q);
    reached = Math.max(reached, lq);
  }
  const bruteCovered = bruteLimit >= Math.min(q0, 10 ** L) - 1;
  solutions.sort((x, y) => (x.q < y.q ? -1 : x.q > y.q ? 1 : 0));
  return { solutions, muMin: m, bruteLimit, horizonLog10: L, reachedLog10: Math.min(L, reached), complete: bruteCovered && passedHorizon };
}

/** How many of the solutions beat exponent μ with q ≤ 10^log10Q. */
export function countAbove(solutions: readonly RothSolution[], mu: number, log10Q: number): number {
  let n = 0;
  for (const s of solutions) if (s.exponent > mu && s.log10q <= log10Q + 1e-12) n++;
  return n;
}
