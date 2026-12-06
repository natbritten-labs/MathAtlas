/**
 * Reserve prices and Myerson's optimal auction (Myerson 1981).
 *
 * A bidder whose value has CDF F and density f has virtual value
 * φ(v) = v − (1 − F(v))/f(v). Expected revenue of any auction equals the
 * expected virtual value of the winner, so the revenue-maximising auction
 * gives the item to the highest non-negative virtual value. With regular,
 * identical bidders that is a second-price auction with reserve r* where
 * φ(r*) = 0, whatever the number of bidders: 1/2 for uniform values on
 * [0, 1], 1/λ for exponential values with rate λ.
 *
 * Bulow & Klemperer (1996): one extra bidder in a plain second-price
 * auction earns more than the optimal auction with one fewer bidder.
 */
import { integrate, type Rand } from './random';

export type ValueDistribution = 'uniform' | 'exponential' | 'high';

export interface Dist {
  F: (v: number) => number;
  f: (v: number) => number;
  /** inverse CDF for sampling */
  inv: (u: number) => number;
  /** upper end used for integration and plotting */
  top: number;
}

/**
 * Value distributions on a common scale: uniform on [0, 1]; exponential
 * with mean 1/4, cut at 1; and F(v) = v², where high values are common.
 */
export function distribution(kind: ValueDistribution): Dist {
  switch (kind) {
    case 'uniform':
      return { F: (v) => clamp01(v), f: (v) => (v >= 0 && v <= 1 ? 1 : 0), inv: (u) => u, top: 1 };
    case 'exponential': {
      // exponential with rate 4, truncated to [0, 1] and renormalised
      const lam = 4;
      const Z = 1 - Math.exp(-lam);
      return {
        F: (v) => (v <= 0 ? 0 : v >= 1 ? 1 : (1 - Math.exp(-lam * v)) / Z),
        f: (v) => (v < 0 || v > 1 ? 0 : (lam * Math.exp(-lam * v)) / Z),
        inv: (u) => -Math.log(1 - u * Z) / lam,
        top: 1,
      };
    }
    case 'high':
      return { F: (v) => clamp01(v) ** 2, f: (v) => (v >= 0 && v <= 1 ? 2 * v : 0), inv: (u) => Math.sqrt(u), top: 1 };
  }
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** φ(v) = v − (1 − F(v)) / f(v). */
export function virtualValue(d: Dist, v: number): number {
  const fv = d.f(v);
  if (fv <= 0) return v >= d.top ? v : -Infinity;
  return v - (1 - d.F(v)) / fv;
}

/** The reserve r* with φ(r*) = 0, by bisection. */
export function optimalReserve(d: Dist): number {
  let lo = 0;
  let hi = d.top;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (virtualValue(d, mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Expected revenue of a second-price auction with reserve r among n
 * bidders: n ∫ᵣ φ(v) F(v)ⁿ⁻¹ f(v) dv, the expected virtual value of the
 * winner (zero when nobody clears the reserve).
 */
export function revenueWithReserve(d: Dist, n: number, r: number): number {
  if (n <= 0 || r >= d.top) return 0;
  const lo = Math.max(0, r);
  // φ(v) f(v) = v f(v) − (1 − F(v)), which stays finite where f vanishes
  return n * integrate((v) => (v * d.f(v) - (1 - d.F(v))) * d.F(v) ** (n - 1), lo, d.top, 1200);
}

/** Closed form of the same for uniform values: (n−1)/(n+1) + rⁿ − 2n r^(n+1)/(n+1). */
export function uniformRevenueWithReserve(n: number, r: number): number {
  const c = clamp01(r);
  return (n - 1) / (n + 1) + c ** n - (2 * n * c ** (n + 1)) / (n + 1);
}

/** Chance the item goes unsold: every value below the reserve. */
export function unsoldChance(d: Dist, n: number, r: number): number {
  return d.F(r) ** n;
}

/** Expected total value created (the winner's value when sold), to show what a reserve destroys. */
export function expectedWelfare(d: Dist, n: number, r: number): number {
  const lo = Math.max(0, r);
  return n * integrate((v) => v * d.F(v) ** (n - 1) * d.f(v), lo, d.top, 1200);
}

/** One second-price auction with reserve, values drawn from d. */
export function sampleReserveAuction(rand: Rand, d: Dist, n: number, r: number): { values: number[]; winner: number; price: number } {
  const values = Array.from({ length: n }, () => d.inv(rand()));
  let w = -1;
  values.forEach((v, i) => {
    if (v >= r && (w < 0 || v > values[w])) w = i;
  });
  if (w < 0) return { values, winner: -1, price: 0 };
  const second = Math.max(r, ...values.filter((_, i) => i !== w));
  return { values, winner: w, price: second };
}

/**
 * Myerson's auction for two bidders with uniform values on [0, ω₁] and
 * [0, ω₂]: virtual values φᵢ(v) = 2v − ωᵢ. The item goes to the larger
 * non-negative virtual value, at the lowest value that would still have won.
 */
export function asymmetricMyerson(values: readonly [number, number], omegas: readonly [number, number]): { winner: number; price: number } {
  const phi = values.map((v, i) => 2 * v - omegas[i]);
  const best = phi[0] >= phi[1] ? 0 : 1;
  if (phi[best] < 0) return { winner: -1, price: 0 };
  const other = 1 - best;
  // the winner keeps winning while 2p − ω ≥ max(0, φ_other)
  const price = (Math.max(0, phi[other]) + omegas[best]) / 2;
  return { winner: best, price };
}

/** Monte Carlo revenue and efficiency of Myerson's asymmetric auction versus plain second price. */
export function compareAsymmetric(rand: Rand, omegas: readonly [number, number], trials: number) {
  let myerson = 0;
  let second = 0;
  let lostToLower = 0;
  let unsold = 0;
  for (let t = 0; t < trials; t++) {
    const v: [number, number] = [rand() * omegas[0], rand() * omegas[1]];
    const m = asymmetricMyerson(v, omegas);
    myerson += m.price;
    second += Math.min(v[0], v[1]);
    if (m.winner < 0) unsold++;
    else if (v[m.winner] < v[1 - m.winner]) lostToLower++;
  }
  return { myerson: myerson / trials, second: second / trials, lostToLower: lostToLower / trials, unsold: unsold / trials };
}

/** Bulow–Klemperer for uniform values: the optimal auction with n bidders vs plain second price with n + 1. */
export function bulowKlemperer(n: number): { optimal: number; extraBidder: number } {
  return { optimal: uniformRevenueWithReserve(n, 0.5), extraBidder: (n + 1 - 1) / (n + 1 + 1) };
}
