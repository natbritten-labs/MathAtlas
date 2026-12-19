/**
 * Spread: variance and standard deviation of a distribution you draw, Chebyshev's inequality
 * against exact tails, and how variance adds for sums.
 */

import { binomialCdf, binomialPmf, normalCdf } from '@/lib/statistics/distributions';

export interface Moments {
  mean: number;
  variance: number;
  sd: number;
}

/** Mean and variance of a distribution on the values with the given (normalised) probabilities. */
export function moments(values: readonly number[], probs: readonly number[]): Moments {
  const total = probs.reduce((a, b) => a + b, 0) || 1;
  const mean = values.reduce((s, v, i) => s + (v * probs[i]) / total, 0);
  const variance = values.reduce((s, v, i) => s + ((v - mean) ** 2 * probs[i]) / total, 0);
  return { mean, variance, sd: Math.sqrt(variance) };
}

/** Chebyshev: P(|X − μ| ≥ kσ) ≤ 1/k², for any distribution with a variance. */
export function chebyshevBound(k: number): number {
  return k <= 1 ? 1 : 1 / (k * k);
}

export type TailCase = 'normal' | 'uniform' | 'exponential' | 'binomial' | 'extreme';

export const TAIL_CASES: readonly { id: TailCase; name: string }[] = [
  { id: 'normal', name: 'Normal' },
  { id: 'uniform', name: 'Uniform' },
  { id: 'exponential', name: 'Exponential' },
  { id: 'binomial', name: 'Binomial(10, ½)' },
  { id: 'extreme', name: 'Chebyshev’s worst case' },
];

/**
 * The exact P(|X − μ| ≥ kσ) for each case. The worst case puts mass 1/(2k₀²) at ±k₀σ and the
 * rest at μ, which meets the bound with equality at k = k₀.
 */
export function exactTail(kind: TailCase, k: number, k0 = 2): number {
  switch (kind) {
    case 'normal':
      return 2 * (1 - normalCdf(k));
    case 'uniform':
      // Uniform on [−√3, √3] has σ = 1.
      return Math.max(0, 1 - k / Math.sqrt(3));
    case 'exponential':
      // Rate 1: μ = σ = 1. The lower tail 1 − k ≥ … only exists for k ≤ 1.
      return Math.exp(-(1 + k)) + (k <= 1 ? 1 - Math.exp(-(1 - k)) : 0);
    case 'binomial': {
      const n = 10;
      const mu = 5;
      const sd = Math.sqrt(2.5);
      let s = 0;
      for (let j = 0; j <= n; j++) if (Math.abs(j - mu) >= k * sd - 1e-12) s += binomialPmf(j, n, 0.5);
      return s;
    }
    case 'extreme':
      return k <= k0 + 1e-12 ? Math.min(1, 1 / (k0 * k0)) : 0;
  }
}

/** Exact distribution of the sum of n independent copies of a die with the given face values and probabilities. */
export function sumDistribution(faces: readonly number[], probs: readonly number[], n: number): Map<number, number> {
  let dist = new Map<number, number>([[0, 1]]);
  for (let i = 0; i < n; i++) {
    const next = new Map<number, number>();
    for (const [s, p] of dist)
      faces.forEach((f, j) => {
        if (probs[j] > 0) next.set(s + f, (next.get(s + f) ?? 0) + p * probs[j]);
      });
    dist = next;
  }
  return dist;
}

/** Variance of X + Y for standard deviations sx, sy and correlation rho. */
export function varianceOfSum(sx: number, sy: number, rho: number): number {
  return sx * sx + sy * sy + 2 * rho * sx * sy;
}

/** Exact P(|S/n − p| ≥ ε) for S ~ Binomial(n, p): the weak law, measured. Edges count as deviations. */
export function binomialDeviation(n: number, p: number, eps: number): number {
  const below = binomialCdf(Math.floor(n * (p - eps) + 1e-9), n, p);
  const above = 1 - binomialCdf(Math.ceil(n * (p + eps) - 1e-9) - 1, n, p);
  return Math.min(1, Math.max(0, below + above));
}

/** A draw from each tail case, standardised to mean 0 and standard deviation 1. */
export function sampleTailCase(rng: () => number, kind: TailCase, k0 = 2): number {
  switch (kind) {
    case 'normal': {
      const u = 1 - rng();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
    }
    case 'uniform':
      return Math.sqrt(3) * (2 * rng() - 1);
    case 'exponential':
      return -Math.log(1 - rng()) - 1;
    case 'binomial': {
      let s = 0;
      for (let i = 0; i < 10; i++) if (rng() < 0.5) s++;
      return (s - 5) / Math.sqrt(2.5);
    }
    case 'extreme': {
      // Mass 1/(2k0²) at each of ±k0 and the rest at 0: variance 1.
      const u = rng();
      const q = 1 / (2 * k0 * k0);
      return u < q ? -k0 : u < 2 * q ? k0 : 0;
    }
  }
}

export type Linking = 'independent' | 'copies' | 'opposites';

/**
 * The sum of n dice that are independent, all showing the same face, or paired off so that each
 * pair shows opposite faces (x and 7 − x). Exact distribution of the sum.
 */
export function linkedDiceSum(n: number, linking: Linking): Map<number, number> {
  const die = [1, 2, 3, 4, 5, 6];
  const p = die.map(() => 1 / 6);
  if (linking === 'independent') return sumDistribution(die, p, n);
  if (linking === 'copies') return new Map(die.map((f) => [n * f, 1 / 6]));
  const pairs = Math.floor(n / 2);
  const out = new Map<number, number>();
  if (n % 2 === 0) out.set(7 * pairs, 1);
  else die.forEach((f) => out.set(7 * pairs + f, 1 / 6));
  return out;
}

/** One draw of that sum. */
export function sampleLinkedDice(rng: () => number, n: number, linking: Linking): number {
  if (linking === 'copies') return n * (1 + Math.floor(rng() * 6));
  if (linking === 'opposites') return 7 * Math.floor(n / 2) + (n % 2 ? 1 + Math.floor(rng() * 6) : 0);
  let s = 0;
  for (let i = 0; i < n; i++) s += 1 + Math.floor(rng() * 6);
  return s;
}
