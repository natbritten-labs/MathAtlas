import { gaussian, type Rng } from './random';

/** Channels that damage a message, and the arithmetic that goes with them. */

/** Binary symmetric channel: each bit flips with probability p, independently. */
export function flipBits(bits: readonly number[], p: number, rng: Rng): number[] {
  return bits.map((b) => (rng() < p ? b ^ 1 : b));
}

/**
 * Additive white Gaussian noise on ±1 signalling: bit 0 is sent as +1 and bit 1 as −1. Returns the
 * received voltages. sigma is the noise standard deviation.
 */
export function noisyVoltages(bits: readonly number[], sigma: number, rng: Rng): number[] {
  return bits.map((b) => 1 - 2 * b + sigma * gaussian(rng));
}

export const hard = (v: number): number => (v < 0 ? 1 : 0);

export const fromDb = (db: number): number => 10 ** (db / 10);
export const toDb = (x: number): number => 10 * Math.log10(x);

/**
 * Noise level for a given Eb/N0 (in dB) at code rate R. The energy of each transmitted ±1 symbol is 1,
 * so a message bit costs 1/R of it, and sigma² = N0/2 = 1/(2 R Eb/N0).
 */
export function sigmaFor(ebN0Db: number, rate: number): number {
  return Math.sqrt(1 / (2 * rate * fromDb(ebN0Db)));
}

/**
 * Complementary error function. A Chebyshev fit (Numerical Recipes' erfcc) with fractional error
 * below 1.2 × 10⁻⁷ everywhere, which matters in the far tail where error rates live.
 */
function erfc(x: number): number {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}

/** Chance that a standard normal exceeds x. */
export const qFunction = (x: number): number => 0.5 * erfc(x / Math.SQRT2);

/** Bit error rate of ±1 signalling with no code. */
export const uncodedBer = (ebN0Db: number): number => qFunction(Math.sqrt(2 * fromDb(ebN0Db)));

/** Binary entropy in bits. */
export function entropy2(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}

/** Capacity of the binary symmetric channel, in bits per use. */
export const bscCapacity = (p: number): number => 1 - entropy2(p);

/** Flip probability at which the binary symmetric channel's capacity equals a rate. */
export function bscLimit(rate: number): number {
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (bscCapacity(mid) > rate) lo = mid;
    else hi = mid;
  }
  return lo;
}

/**
 * Smallest Eb/N0 (dB) at which reliable communication is possible at spectral efficiency eta bits per
 * second per hertz, for any signalling: (2^eta − 1)/eta. As eta → 0 it falls to ln 2, or −1.59 dB.
 */
export function shannonEbN0(eta: number): number {
  return toDb(eta <= 1e-9 ? Math.LN2 : (2 ** eta - 1) / eta);
}

/** Exact binomial tail P(X > t) for n trials at probability p, summed from the small end. */
export function binomialTail(n: number, p: number, t: number): number {
  if (t >= n || p <= 0) return 0;
  if (t < 0 || p >= 1) return 1;
  const logP = Math.log(p);
  const logQ = Math.log1p(-p);
  let logC = 0;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    if (k > 0) logC += Math.log(n - k + 1) - Math.log(k);
    if (k > t) sum += Math.exp(logC + k * logP + (n - k) * logQ);
  }
  return Math.min(1, sum);
}

/** Error rate seen in a simulation, with a 95% Wilson interval. With no errors seen, only `high` means anything. */
export interface Estimate {
  errors: number;
  trials: number;
  rate: number;
  low: number;
  high: number;
}

export function estimate(errors: number, trials: number): Estimate {
  if (trials <= 0) return { errors: 0, trials: 0, rate: 0, low: 0, high: 1 };
  const z = 1.96;
  const f = errors / trials;
  const d = 1 + (z * z) / trials;
  const mid = (f + (z * z) / (2 * trials)) / d;
  const half = (z * Math.sqrt((f * (1 - f)) / trials + (z * z) / (4 * trials * trials))) / d;
  return { errors, trials, rate: f, low: errors === 0 ? 0 : Math.max(0, mid - half), high: Math.min(1, mid + half) };
}
