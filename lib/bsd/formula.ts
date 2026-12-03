/**
 * The Birch and Swinnerton-Dyer formula, every term computed.
 *
 * For an elliptic curve E over ℚ of rank r, the conjecture says L(E, s)
 * vanishes to order exactly r at s = 1, and that the leading Taylor
 * coefficient is
 *
 *   L⁽ʳ⁾(E, 1) / r!  =  Ω · R · ∏ c_p · #Sha  /  #E(ℚ)²_tors
 *
 * with Ω the real period, R the regulator of a basis of the free part, c_p
 * the Tamagawa numbers and Sha the Tate–Shafarevich group. Every term except
 * #Sha can be computed, so solving for it gives the "analytic order of Sha",
 * which the conjecture predicts is a whole number, and in fact a perfect
 * square (Cassels). This file does that for a catalogue curve, from:
 *   - point counts → the L-series → L⁽ʳ⁾(E, 1)/r!   (lib/langlands/lfunction)
 *   - the AGM → Ω                                  (./period)
 *   - canonical heights of the generators → R       (./heights)
 *   - Tamagawa numbers from the reduction type (catalogue curves are semistable)
 *   - Nagell–Lutz → the torsion points              (./torsion)
 */

import { traceOfFrobenius } from '@/lib/langlands/elliptic';
import { multiplicativeExtension } from '@/lib/langlands/qseries';
import { smallestPrimeFactors } from '@/lib/langlands/arith';
import { badPrimes, invariants, type Curve } from './curve';
import { analyticRank, leadingTaylorCoefficient, type LData } from '@/lib/langlands/lfunction';
import type { CatalogueEntry } from './catalogue';
import { regulator } from './heights';
import { realPeriod, tamagawaMultiplicative } from './period';
import { torsionPoints } from './torsion';

/** Dirichlet coefficients needed for about 15 digits in the L-function integral. */
export function coefficientsNeeded(conductor: number): number {
  return Math.ceil((36 * Math.sqrt(conductor)) / (2 * Math.PI)) + 5;
}

/**
 * The Dirichlet coefficients a(1 … maxN) of L(E, s) from point counts, as in
 * the Langlands module's lSeriesCoefficients but deciding which primes are bad
 * from the exact discriminant, so curves with large coefficients (whose
 * discriminant passes 2⁵³) get the right Euler factors. The equation must be
 * minimal.
 */
export function lCoefficients(E: Curve, maxN: number): Float64Array {
  const disc = invariants(E).discriminant;
  const spf = smallestPrimeFactors(maxN);
  const ap = new Float64Array(maxN + 1);
  const bad = new Uint8Array(maxN + 1);
  for (let p = 2; p <= maxN; p++) {
    if (spf[p] !== p) continue;
    ap[p] = traceOfFrobenius(E, p);
    if (disc % BigInt(p) === BigInt(0)) bad[p] = 1;
  }
  return multiplicativeExtension(maxN, (p, k, prev1, prev2) => {
    if (k === 1) return ap[p];
    return bad[p] ? ap[p] * prev1 : ap[p] * prev1 - p * prev2;
  });
}

const lCache = new Map<string, LData>();

/** L-function data for a catalogue curve: its a(n) from point counts, cached. */
export function lDataOf(entry: CatalogueEntry): LData {
  let data = lCache.get(entry.label);
  if (!data) {
    data = {
      conductor: entry.conductor,
      rootNumber: entry.rank % 2 === 0 ? 1 : -1,
      coefficients: lCoefficients(entry.curve, coefficientsNeeded(entry.conductor)),
    };
    lCache.set(entry.label, data);
  }
  return data;
}

/**
 * The bad primes of a catalogue curve with their Tamagawa numbers. Every
 * catalogue curve is semistable, so each is computed from the equation.
 */
export function tamagawaNumbers(entry: CatalogueEntry): { p: number; c: number }[] {
  return badPrimes(entry.curve).map((p) => {
    const c = tamagawaMultiplicative(entry.curve, p);
    if (c === null) throw new Error(`${entry.label} has additive reduction at ${p}`);
    return { p, c };
  });
}

export interface BsdTerms {
  /** Order of vanishing of L(E, s) at s = 1, found numerically. */
  analyticRank: number;
  /** L⁽ʳ⁾(E, 1)/r! with r the analytic rank. */
  leading: number;
  realPeriod: number;
  regulator: number;
  /** Tamagawa numbers by bad prime. */
  tamagawa: { p: number; c: number }[];
  tamagawaProduct: number;
  torsionOrder: number;
  /** leading · tors² / (Ω · R · ∏c): the order of Sha the formula predicts. */
  shaAnalytic: number;
}

const termsCache = new Map<string, BsdTerms>();

export function bsdTerms(entry: CatalogueEntry): BsdTerms {
  const cached = termsCache.get(entry.label);
  if (cached) return cached;
  const data = lDataOf(entry);
  const r = analyticRank(data);
  const leading = leadingTaylorCoefficient(data, r);
  const omega = realPeriod(entry.curve);
  const reg = regulator(entry.curve, entry.generators);
  const tamagawa = tamagawaNumbers(entry);
  const tamagawaProduct = tamagawa.reduce((s, t) => s * t.c, 1);
  const torsionOrder = torsionPoints(entry.curve).length;
  const shaAnalytic = (leading * torsionOrder * torsionOrder) / (omega * reg * tamagawaProduct);
  const terms: BsdTerms = {
    analyticRank: r,
    leading,
    realPeriod: omega,
    regulator: reg,
    tamagawa,
    tamagawaProduct,
    torsionOrder,
    shaAnalytic,
  };
  termsCache.set(entry.label, terms);
  return terms;
}

/** The nearest perfect square to x and how far x is from it. */
export function nearestSquare(x: number): { square: number; root: number; error: number } {
  const root = Math.max(0, Math.round(Math.sqrt(Math.max(0, x))));
  const square = root * root;
  return { square, root, error: Math.abs(x - square) };
}

/**
 * How badly the theta relation F(1/u) = w·u²·F(u), with F(u) = Σ a(n) e^(−2πnu/√N),
 * fails for a guessed conductor N and sign w, relative to the size of the terms
 * (largest over a few u). Modularity makes it hold, to rounding, exactly when N
 * is the conductor and w the root number; a wrong guess leaves a residual of
 * order 1. So it finds both from point counts alone. `coefficients` must reach
 * about coefficientsNeeded(N).
 */
export function functionalEquationResidual(coefficients: ArrayLike<number>, conductor: number, rootNumber: 1 | -1): number {
  const F = (u: number) => {
    const rate = (2 * Math.PI * u) / Math.sqrt(conductor);
    let sum = 0;
    let size = 0;
    for (let n = 1; n < coefficients.length; n++) {
      const e = rate * n;
      if (e > 40) break;
      const term = coefficients[n] * Math.exp(-e);
      sum += term;
      size += Math.abs(term);
    }
    return { sum, size };
  };
  let worst = 0;
  for (const u of [1.1, 1.25, 1.4]) {
    const a = F(1 / u);
    const b = F(u);
    const residual = Math.abs(a.sum - rootNumber * u * u * b.sum);
    worst = Math.max(worst, residual / Math.max(1e-300, a.size + u * u * b.size));
  }
  return worst;
}
