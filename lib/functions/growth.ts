import { mulberry32 } from '@/lib/rl/random';

/** Exponential change: doubling, continuous compounding, random decay and the logistic limit. */

/** Time for a quantity growing by `rate` per unit time (0.07 = 7%) to double. */
export const doublingTime = (rate: number) => Math.LN2 / Math.log1p(rate);

/** The growth factor over one unit of time when a rate is split into n equal compoundings: (1 + r/n)ⁿ. */
export const compounded = (rate: number, n: number) => Math.exp(n * Math.log1p(rate / n));

/** The staircase of a balance compounded n times a year, for `years` years. */
export function compoundingSteps(rate: number, n: number, years: number): [number, number][] {
  const out: [number, number][] = [[0, 1]];
  let balance = 1;
  for (let k = 1; k <= Math.round(n * years); k++) {
    out.push([k / n, balance]);
    balance *= 1 + rate / n;
    out.push([k / n, balance]);
  }
  return out;
}

/** 1 + 1 + 1/2! + … + 1/k!, the quick way to e. */
export function eBySeries(k: number): number {
  let sum = 0;
  let term = 1;
  for (let i = 0; i <= k; i++) {
    sum += term;
    term /= i + 1;
  }
  return sum;
}

/** The first whole number from which 2ˣ stays above xⁿ. */
export function overtakes(base: number, power: number): number {
  let last = 0;
  // Compare logarithms: x·ln b against n·ln x, so nothing overflows.
  for (let x = 1; x <= 10_000; x++) if (x * Math.log(base) <= power * Math.log(x) + 1e-12) last = x;
  return last + 1;
}

export interface Logistic {
  limit: number;
  rate: number;
  /** When it reaches half its limit. */
  middle: number;
}

export const logistic = ({ limit, rate, middle }: Logistic) => (t: number) => limit / (1 + Math.exp(-rate * (t - middle)));

/** Lifetimes of `n` atoms in half-lives: each has a half chance of surviving every half-life. */
export function atomLifetimes(n: number, seed: number): number[] {
  const random = mulberry32(seed);
  return Array.from({ length: n }, () => -Math.log2(1 - random()));
}

/** Half-lives in years: NNDC/IAEA evaluated values, rounded. */
export const ISOTOPES = [
  { id: 'c14', name: 'Carbon-14', halfLife: 5700, unit: 'years' },
  { id: 'i131', name: 'Iodine-131', halfLife: 8.02, unit: 'days' },
  { id: 'u238', name: 'Uranium-238', halfLife: 4.47, unit: 'billion years' },
] as const;

/** Age from the share of the original that is left. */
export const ageFromShare = (share: number, halfLife: number) => -halfLife * Math.log2(share);
